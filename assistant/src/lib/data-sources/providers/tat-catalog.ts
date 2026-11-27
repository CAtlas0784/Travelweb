/**
 * Tourism Authority of Thailand — Open Data Catalog provider.
 *
 * Source: https://datacatalog.tat.or.th (CKAN), dataset `tourist-attraction`,
 * licensed "Open Data Common". Verified live on 2026-11-27: 8,634 records,
 * all 77 provinces, bilingual names/descriptions, free-text coordinates in
 * ATT_LOCATION ("lat, lng"), categories via ATT_CATEGORY/ATT_TYPE labels.
 *
 * The resource URL is resolved dynamically through package_show (never
 * hardcoded) so dataset updates are picked up. Descriptions arrive as HTML
 * and are stripped to plain text. Unknown fields stay null — nothing is
 * inferred or fabricated.
 */

import type {
  ImportAdapter,
  NormalizedBatch,
  NormalizedCategory,
  NormalizedPlace,
  SyncContext,
} from '../types';
import { packageShow, pickResource, downloadResource, type CkanPackage } from '../adapters/ckan';
import { parseLatLng, sanitizeUrl, stripHtml } from '../normalizers/text';

const CKAN_BASE = 'https://datacatalog.tat.or.th';
const DATASET_ID = 'tourist-attraction';
export const TAT_DATASET_URL = `${CKAN_BASE}/dataset/${DATASET_ID}`;

interface TatAttractionRecord {
  ATT_ID: string;
  ATT_NAME_TH: string | null;
  ATT_NAME_EN: string | null;
  ATT_DETAIL_TH: string | null;
  ATT_DETAIL_EN: string | null;
  ATT_ADDRESS: string | null;
  ATT_PROVINCE_ID: string | null;
  ATT_TEL: string | null;
  ATT_WEBSITE: string | null;
  ATT_START_END: string | null;
  ATT_FEE_TH: string | null;
  ATT_FEE_EN: string | null;
  ATT_LOCATION: string | null;
  ATT_CATEGORY: number | null;
  ATT_TYPE: number | null;
  REGION_NAME_TH: string | null;
  PROVINCE_NAME_TH: string | null;
  DISTRICT_NAME_TH: string | null;
  SUBDISTRICT_NAME_TH: string | null;
  ATT_CATEGORY_LABEL: string | null;
  ATT_TYPE_LABEL: string | null;
}

/** TAT top-level category labels → platform root category slugs. */
const ROOT_CATEGORY_MAP: Record<string, { slug: string; nameEn: string }> = {
  'แหล่งท่องเที่ยวทางประวัติศาสตร์ และวัฒนธรรม': { slug: 'history-culture', nameEn: 'History & Culture' },
  'แหล่งท่องเที่ยวทางธรรมชาติ': { slug: 'nature', nameEn: 'Nature' },
  'แหล่งท่องเที่ยวสำหรับกิจกรรมพิเศษ นันทนาการ และความสนใจพิเศษ': {
    slug: 'activities',
    nameEn: 'Activities & Special Interests',
  },
};

export function rootCategoryForLabel(label: string | null): { slug: string; nameTh: string; nameEn: string } | null {
  if (!label) return null;
  const mapped = ROOT_CATEGORY_MAP[label];
  if (!mapped) return null;
  return { slug: mapped.slug, nameTh: label, nameEn: mapped.nameEn };
}

/** Builds the category taxonomy (roots + TAT subtype children) from the records. */
function buildCategories(records: TatAttractionRecord[]): NormalizedCategory[] {
  const categories: NormalizedCategory[] = [];
  const seenRoots = new Set<string>();
  const seenChildren = new Set<string>();

  for (const record of records) {
    const root = rootCategoryForLabel(record.ATT_CATEGORY_LABEL);
    if (root && !seenRoots.has(root.slug)) {
      seenRoots.add(root.slug);
      categories.push({ slug: root.slug, nameTh: root.nameTh, nameEn: root.nameEn, parentSlug: null, sortOrder: categories.length });
    }
    if (root && record.ATT_TYPE_LABEL && record.ATT_TYPE !== null) {
      const childSlug = `tat-type-${record.ATT_TYPE}`;
      if (!seenChildren.has(childSlug)) {
        seenChildren.add(childSlug);
        categories.push({
          slug: childSlug,
          nameTh: record.ATT_TYPE_LABEL,
          nameEn: null,
          parentSlug: root.slug,
          sortOrder: record.ATT_TYPE,
        });
      }
    }
  }
  return categories;
}

function normalizeRecord(record: TatAttractionRecord): NormalizedPlace | null {
  const nameTh = record.ATT_NAME_TH?.trim();
  if (!record.ATT_ID || !nameTh) return null;

  const coordinates = parseLatLng(record.ATT_LOCATION);
  const root = rootCategoryForLabel(record.ATT_CATEGORY_LABEL);
  const categorySlugs: string[] = [];
  if (root) categorySlugs.push(root.slug);
  if (root && record.ATT_TYPE !== null) categorySlugs.push(`tat-type-${record.ATT_TYPE}`);

  return {
    externalId: record.ATT_ID,
    nameTh,
    nameEn: record.ATT_NAME_EN?.trim() || null,
    descriptionTh: stripHtml(record.ATT_DETAIL_TH),
    descriptionEn: stripHtml(record.ATT_DETAIL_EN),
    lat: coordinates?.lat ?? null,
    lng: coordinates?.lng ?? null,
    addressTh: record.ATT_ADDRESS?.trim() || null,
    websiteUrl: sanitizeUrl(record.ATT_WEBSITE),
    phone: record.ATT_TEL?.trim().slice(0, 120) || null,
    openingHoursRaw: record.ATT_START_END?.trim() || null,
    admissionRaw: record.ATT_FEE_TH?.trim() || record.ATT_FEE_EN?.trim() || null,
    categorySlugs,
    provinceNameTh: record.PROVINCE_NAME_TH?.trim() || null,
    districtNameTh: record.DISTRICT_NAME_TH?.trim() || null,
    subdistrictNameTh: record.SUBDISTRICT_NAME_TH?.trim() || null,
    originalUrl: TAT_DATASET_URL,
    raw: record,
  };
}

export class TatCatalogAdapter implements ImportAdapter {
  readonly sourceSlug = 'tat-open-catalog';
  readonly kind = 'places' as const;
  readonly label = 'TAT Open Data Catalog — tourist attractions';

  async fetchNormalized(context: SyncContext): Promise<NormalizedBatch> {
    context.logger.info('Resolving TAT tourist-attraction resource via CKAN package_show');
    const pkg: CkanPackage = await packageShow(CKAN_BASE, DATASET_ID);
    const resource = pickResource(pkg, 'json');
    if (!resource?.url) {
      throw new Error(`TAT dataset ${DATASET_ID} has no JSON resource`);
    }
    context.logger.info('Downloading TAT attraction JSON', {
      url: resource.url,
      sizeBytes: resource.size ?? null,
    });

    const text = await downloadResource(resource.url);
    const parsed = JSON.parse(text) as Record<string, unknown>;
    const recordsKey = Object.keys(parsed)[0];
    const records = parsed[recordsKey];
    if (!Array.isArray(records)) {
      throw new Error('TAT attraction JSON has an unexpected top-level structure');
    }

    const places: NormalizedPlace[] = [];
    let skipped = 0;
    for (const record of records as TatAttractionRecord[]) {
      const normalized = normalizeRecord(record);
      if (normalized) places.push(normalized);
      else skipped += 1;
    }

    context.logger.info('Normalized TAT records', { fetched: records.length, normalized: places.length, skipped });

    return { kind: 'places', categories: buildCategories(records as TatAttractionRecord[]), places };
  }
}
