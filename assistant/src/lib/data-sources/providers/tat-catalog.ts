/**
 * Tourism Authority of Thailand — Open Data Catalog provider.
 *
 * Source: https://datacatalog.tat.or.th (CKAN), dataset `tourist-attraction`,
 * licensed "Open Data Common". Verified live on 2026-11-27: 8,634 records,
 * all 77 provinces, bilingual names/descriptions, free-text coordinates in
 * ATT_LOCATION ("lat, lng"), categories via ATT_CATEGORY/ATT_TYPE labels.
 * No image fields exist in this dataset — images stay empty rather than
 * being invented.
 *
 * The resource URL is resolved dynamically through package_show (never
 * hardcoded) so dataset updates are picked up. Province names are matched
 * against the geo snapshot through an injected resolver so the provider
 * stays decoupled from the geography source. Descriptions arrive as HTML
 * and are stripped to plain text.
 */

import type {
  CategoryRecord,
  PlaceRecord,
  ProviderResult,
  SourceProvider,
} from '../types';
import { packageShow, pickResource, downloadResource, type CkanPackage } from '../adapters/ckan';
import { parseLatLng, sanitizeUrl, slugifyLatin, stripHtml } from '../normalizers/text';

export const TAT_CKAN_BASE = 'https://datacatalog.tat.or.th';
export const TAT_DATASET_ID = 'tourist-attraction';
export const TAT_DATASET_URL = `${TAT_CKAN_BASE}/dataset/${TAT_DATASET_ID}`;

export interface TatAttractionRecord {
  ATT_ID: string;
  ATT_NAME_TH: string | null;
  ATT_NAME_EN: string | null;
  ATT_DETAIL_TH: string | null;
  ATT_DETAIL_EN: string | null;
  ATT_ADDRESS: string | null;
  ATT_TEL: string | null;
  ATT_WEBSITE: string | null;
  ATT_START_END: string | null;
  ATT_FEE_TH: string | null;
  ATT_FEE_EN: string | null;
  ATT_LOCATION: string | null;
  ATT_CATEGORY: number | null;
  ATT_TYPE: number | null;
  ATT_UPDATED_DATE: string | null;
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

/**
 * Defensive text coercion: the TAT export contains non-string values in
 * fields that are usually strings (e.g. numeric or null ATT_FEE_*).
 * Numbers are stringified; anything else becomes null.
 */
function textOrNull(value: unknown, maxLength = 4000): string | null {
  if (value === null || value === undefined) return null;
  const text = typeof value === 'number' ? String(value) : typeof value === 'string' ? value : null;
  if (text === null) return null;
  const trimmed = text.trim();
  if (trimmed.length === 0) return null;
  return trimmed.slice(0, maxLength);
}

export function buildCategories(records: TatAttractionRecord[]): CategoryRecord[] {
  const categories: CategoryRecord[] = [];
  const seenRoots = new Set<string>();
  const seenChildren = new Set<string>();

  for (const record of records) {
    const root = rootCategoryForLabel(record.ATT_CATEGORY_LABEL);
    if (root && !seenRoots.has(root.slug)) {
      seenRoots.add(root.slug);
      categories.push({
        slug: root.slug,
        nameTh: root.nameTh,
        nameEn: root.nameEn,
        parentSlug: null,
        sortOrder: categories.length,
      });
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

export interface TatProviderOptions {
  /** Maps the source's Thai province name to a geo snapshot slug; null = unmatched. */
  resolveProvinceSlug?: (provinceNameTh: string) => string | null;
}

export function createTatCatalogProvider(options: TatProviderOptions): SourceProvider {
  const { resolveProvinceSlug } = options;

  return {
    slug: 'tat-open-catalog',
    label: 'TAT Open Data Catalog — tourist attractions',
    kind: 'places',

    async load(): Promise<ProviderResult> {
      const pkg: CkanPackage = await packageShow(TAT_CKAN_BASE, TAT_DATASET_ID);
      const resource = pickResource(pkg, 'json');
      if (!resource?.url) {
        throw new Error(`TAT dataset ${TAT_DATASET_ID} has no JSON resource`);
      }

      const text = await downloadResource(resource.url);
      const parsed = JSON.parse(text) as Record<string, unknown>;
      const recordsKey = Object.keys(parsed)[0];
      const records = parsed[recordsKey];
      if (!Array.isArray(records)) {
        throw new Error('TAT attraction JSON has an unexpected top-level structure');
      }

      const places: PlaceRecord[] = [];
      const usedSlugs = new Set<string>();
      let unmatchedProvince = 0;

      for (const raw of records as TatAttractionRecord[]) {
        const nameTh = textOrNull(raw.ATT_NAME_TH, 300);
        const externalId = textOrNull(raw.ATT_ID, 60);
        if (!externalId || !nameTh) continue;

        const coordinates = parseLatLng(textOrNull(raw.ATT_LOCATION, 60));
        const root = rootCategoryForLabel(textOrNull(raw.ATT_CATEGORY_LABEL, 200));
        const categorySlugs: string[] = [];
        if (root) categorySlugs.push(root.slug);
        if (root && typeof raw.ATT_TYPE === 'number') categorySlugs.push(`tat-type-${raw.ATT_TYPE}`);

        const provinceName = textOrNull(raw.PROVINCE_NAME_TH, 120);
        let provinceSlug: string | null = null;
        if (provinceName && resolveProvinceSlug) {
          provinceSlug = resolveProvinceSlug(provinceName);
          if (!provinceSlug) unmatchedProvince += 1;
        }

        // Deterministic slug: English name when available, otherwise the
        // source record id (never a made-up transliteration).
        const base = slugifyLatin(textOrNull(raw.ATT_NAME_EN, 300)) ?? `tat-${externalId}`;
        let slug = base;
        let counter = 2;
        while (usedSlugs.has(slug)) {
          slug = `${base}-${counter}`;
          counter += 1;
        }
        usedSlugs.add(slug);

        places.push({
          id: `tat-open-catalog:${externalId}`,
          slug,
          nameTh,
          nameEn: textOrNull(raw.ATT_NAME_EN, 300),
          descriptionTh: stripHtml(textOrNull(raw.ATT_DETAIL_TH, 6000)),
          descriptionEn: stripHtml(textOrNull(raw.ATT_DETAIL_EN, 6000)),
          categorySlugs,
          provinceSlug,
          districtNameTh: textOrNull(raw.DISTRICT_NAME_TH, 120),
          subdistrictNameTh: textOrNull(raw.SUBDISTRICT_NAME_TH, 120),
          latitude: coordinates?.lat ?? null,
          longitude: coordinates?.lng ?? null,
          addressTh: textOrNull(raw.ATT_ADDRESS, 400),
          websiteUrl: sanitizeUrl(textOrNull(raw.ATT_WEBSITE, 500)),
          phone: textOrNull(raw.ATT_TEL, 120),
          openingHoursRaw: textOrNull(raw.ATT_START_END, 300),
          admissionRaw: textOrNull(raw.ATT_FEE_TH, 300) ?? textOrNull(raw.ATT_FEE_EN, 300),
          images: [],
          sourceSlug: 'tat-open-catalog',
          lastUpdated: textOrNull(raw.ATT_UPDATED_DATE, 40),
          dataStatus: 'official',
        });
      }

      return { kind: 'places', categories: buildCategories(records as TatAttractionRecord[]), places, unmatchedProvince };
    },
  };
}
