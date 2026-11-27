/**
 * Thai administrative hierarchy provider.
 *
 * Source: thailand-geography-data/thailand-geography-json (MIT license,
 * verified 2026-11-27): 6 regions, 77 provinces, 928 districts, 7,436
 * subdistricts with standard province/district codes and Thai + English
 * names. Pinned to the repository's master branch; the exact commit is
 * recorded in data_sources.notes when the sync runs.
 *
 * Regions/provinces/districts get kebab-case slugs derived from the
 * English names (they drive all public URLs). Subdistricts have no slug
 * (they are not addressable pages).
 */

import type {
  ImportAdapter,
  NormalizedBatch,
  NormalizedDistrict,
  NormalizedProvince,
  NormalizedRegion,
  NormalizedSubdistrict,
} from '../types';
import { slugifyLatin } from '../normalizers/text';

const BASE_RAW_URL =
  'https://raw.githubusercontent.com/thailand-geography-data/thailand-geography-json/master/src';
export const THAI_GEOGRAPHY_SOURCE_URL = 'https://github.com/thailand-geography-data/thailand-geography-json';

interface RawRegion {
  regionCode: number;
  regionNameEn: string;
  regionNameTh: string;
  provinceCodes: number[];
}

interface RawProvince {
  id: number;
  provinceCode: number;
  provinceNameEn: string;
  provinceNameTh: string;
}

interface RawDistrict {
  id: number;
  provinceCode: number;
  districtCode: number;
  districtNameEn: string;
  districtNameTh: string;
  postalCode?: number;
}

interface RawSubdistrict {
  id: number;
  provinceCode: number;
  districtCode: number;
  subdistrictCode: number;
  subdistrictNameEn: string;
  subdistrictNameTh: string;
  postalCode?: number;
}

async function fetchJsonFile<T>(file: string): Promise<T> {
  const response = await fetch(`${BASE_RAW_URL}/${file}`, {
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) {
    throw new Error(`thailand-geography-json: ${file} download failed (${response.status})`);
  }
  return (await response.json()) as T;
}

function uniqueSlug(base: string | null, fallback: string, used: Set<string>): string {
  const slug = base ?? fallback;
  let candidate = slug;
  let counter = 2;
  while (used.has(candidate)) {
    candidate = `${slug}-${counter}`;
    counter += 1;
  }
  used.add(candidate);
  return candidate;
}

export class ThaiGeographyAdapter implements ImportAdapter {
  readonly sourceSlug = 'thai-geography-dataset';
  readonly kind = 'geo' as const;
  readonly label = 'Thailand geography dataset (regions/provinces/districts/subdistricts)';

  async fetchNormalized(): Promise<NormalizedBatch> {
    const [rawRegions, rawProvinces, rawDistricts, rawSubdistricts] = await Promise.all([
      fetchJsonFile<RawRegion[]>('regions.json'),
      fetchJsonFile<RawProvince[]>('provinces.json'),
      fetchJsonFile<RawDistrict[]>('districts.json'),
      fetchJsonFile<RawSubdistrict[]>('subdistricts.json'),
    ]);

    const regions: NormalizedRegion[] = [];
    const regionByCode = new Map<number, NormalizedRegion>();
    const regionSlugs = new Set<string>();
    for (const region of rawRegions) {
      const normalized: NormalizedRegion = {
        slug: uniqueSlug(slugifyLatin(region.regionNameEn), `region-${region.regionCode}`, regionSlugs),
        nameTh: region.regionNameTh,
        nameEn: region.regionNameEn,
      };
      regions.push(normalized);
      regionByCode.set(region.regionCode, normalized);
    }

    const regionSlugByProvince = new Map<number, string>();
    for (const region of rawRegions) {
      const normalized = regionByCode.get(region.regionCode);
      if (!normalized) continue;
      for (const provinceCode of region.provinceCodes) {
        regionSlugByProvince.set(provinceCode, normalized.slug);
      }
    }

    const provinces: NormalizedProvince[] = [];
    const provinceSlugs = new Set<string>();
    for (const province of rawProvinces) {
      const regionSlug = regionSlugByProvince.get(province.provinceCode);
      if (!regionSlug) {
        // Should never happen with this dataset; surfaced instead of guessed.
        throw new Error(
          `Province ${province.provinceNameEn} (${province.provinceCode}) has no region in regions.json`,
        );
      }
      provinces.push({
        code: province.provinceCode,
        slug: uniqueSlug(slugifyLatin(province.provinceNameEn), `province-${province.provinceCode}`, provinceSlugs),
        nameTh: province.provinceNameTh,
        nameEn: province.provinceNameEn,
        regionSlug,
      });
    }

    const districtSlugCollision = new Set<string>();
    const districts: NormalizedDistrict[] = rawDistricts.map((district) => ({
      code: district.districtCode,
      provinceCode: district.provinceCode,
      slug: uniqueSlug(slugifyLatin(district.districtNameEn), `district-${district.districtCode}`, districtSlugCollision),
      nameTh: district.districtNameTh,
      nameEn: district.districtNameEn || null,
    }));

    const subdistricts: NormalizedSubdistrict[] = rawSubdistricts.map((subdistrict) => ({
      code: subdistrict.subdistrictCode,
      districtCode: subdistrict.districtCode,
      nameTh: subdistrict.subdistrictNameTh,
      nameEn: subdistrict.subdistrictNameEn || null,
      zipCode: subdistrict.postalCode ? String(subdistrict.postalCode) : null,
    }));

    return { kind: 'geo', regions, provinces, districts, subdistricts };
  }
}
