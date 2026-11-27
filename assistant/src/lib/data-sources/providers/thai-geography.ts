/**
 * Thai administrative hierarchy provider.
 *
 * Source: thailand-geography-data/thailand-geography-json (MIT license,
 * verified live 2026-11-27): 6 regions, 77 provinces, 928 districts with
 * standard codes and Thai + English names. Subdistricts (7,436) are also
 * available from the same dataset but are not needed by the current UI;
 * they are intentionally not loaded to keep the snapshot lean.
 *
 * Slugs are kebab-case from the English names and drive all public URLs.
 */

import type {
  DistrictRecord,
  ProvinceRecord,
  ProviderResult,
  RegionRecord,
  SourceProvider,
} from '../types';

const BASE_RAW_URL =
  'https://raw.githubusercontent.com/thailand-geography-data/thailand-geography-json/master/src';
export const THAI_GEOGRAPHY_SOURCE_URL =
  'https://github.com/thailand-geography-data/thailand-geography-json';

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
}

async function fetchJsonFile<T>(file: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${BASE_RAW_URL}/${file}`, {
    signal: signal ?? AbortSignal.timeout(60_000),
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

export function createThaiGeographyProvider(): SourceProvider {
  return {
    slug: 'thai-geography-dataset',
    label: 'Thailand geography dataset (regions/provinces/districts)',
    kind: 'geo',

    async load(context): Promise<ProviderResult> {
      const { slugifyLatin } = await import('../normalizers/text');
      const [rawRegions, rawProvinces, rawDistricts] = await Promise.all([
        fetchJsonFile<RawRegion[]>('regions.json', context?.signal),
        fetchJsonFile<RawProvince[]>('provinces.json', context?.signal),
        fetchJsonFile<RawDistrict[]>('districts.json', context?.signal),
      ]);

      const regions: RegionRecord[] = [];
      const regionByCode = new Map<number, RegionRecord>();
      const regionSlugs = new Set<string>();
      for (const region of rawRegions) {
        const normalized: RegionRecord = {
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

      const provinces: ProvinceRecord[] = [];
      const provinceSlugs = new Set<string>();
      for (const province of rawProvinces) {
        const regionSlug = regionSlugByProvince.get(province.provinceCode);
        if (!regionSlug) {
          throw new Error(
            `Province ${province.provinceNameEn} (${province.provinceCode}) has no region in regions.json`,
          );
        }
        provinces.push({
          code: province.provinceCode,
          slug: uniqueSlug(
            slugifyLatin(province.provinceNameEn),
            `province-${province.provinceCode}`,
            provinceSlugs,
          ),
          nameTh: province.provinceNameTh,
          nameEn: province.provinceNameEn,
          regionSlug,
        });
      }

      const districtSlugs = new Set<string>();
      const districts: DistrictRecord[] = rawDistricts.map((district) => ({
        code: district.districtCode,
        provinceCode: district.provinceCode,
        slug: uniqueSlug(
          slugifyLatin(district.districtNameEn),
          `district-${district.districtCode}`,
          districtSlugs,
        ),
        nameTh: district.districtNameTh,
        nameEn: district.districtNameEn || null,
      }));

      return { kind: 'geo', regions, provinces, districts };
    },
  };
}
