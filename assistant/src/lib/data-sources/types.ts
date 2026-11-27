/**
 * Data-source layer types.
 *
 * External providers NEVER have their response formats leak past the
 * adapters: providers fetch + normalize into the shapes below, and the
 * sync runner persists only normalized data with provenance.
 */

export interface NormalizedRegion {
  slug: string;
  nameTh: string;
  nameEn: string;
}

export interface NormalizedProvince {
  /** Standard Thai province code (10..96). */
  code: number;
  slug: string;
  nameTh: string;
  nameEn: string;
  regionSlug: string;
}

export interface NormalizedDistrict {
  /** DOPA-style code 'ppdd'. */
  code: number;
  provinceCode: number;
  slug: string;
  nameTh: string;
  nameEn: string | null;
}

export interface NormalizedSubdistrict {
  /** DOPA-style code 'ppddtt'. */
  code: number;
  districtCode: number;
  nameTh: string;
  nameEn: string | null;
  zipCode: string | null;
}

export interface NormalizedPlace {
  externalId: string;
  nameTh: string;
  nameEn: string | null;
  descriptionTh: string | null;
  descriptionEn: string | null;
  lat: number | null;
  lng: number | null;
  addressTh: string | null;
  websiteUrl: string | null;
  phone: string | null;
  /** Raw free-text opening hours; never parsed into fabricated structured hours. */
  openingHoursRaw: string | null;
  /** Raw free-text admission/fee info; null = unknown. */
  admissionRaw: string | null;
  /** Category slugs (roots like 'nature' or source-typed children like 'tat-type-43'). */
  categorySlugs: string[];
  provinceNameTh: string | null;
  districtNameTh: string | null;
  subdistrictNameTh: string | null;
  /** Where this record can be viewed at the source (dataset page if no per-record URL). */
  originalUrl: string | null;
  /** Untouched original payload, stored on external_records for review. */
  raw: unknown;
}

export interface NormalizedCategory {
  slug: string;
  nameTh: string;
  nameEn: string | null;
  /** Parent category slug for child categories; null = root. */
  parentSlug: string | null;
  sortOrder: number;
}

export type NormalizedBatch =
  | {
      kind: 'geo';
      regions: NormalizedRegion[];
      provinces: NormalizedProvince[];
      districts: NormalizedDistrict[];
      subdistricts: NormalizedSubdistrict[];
    }
  | { kind: 'places'; categories: NormalizedCategory[]; places: NormalizedPlace[] };

export interface SyncLogger {
  info(message: string, context?: Record<string, unknown>): void;
  warn(message: string, context?: Record<string, unknown>): void;
  error(message: string, context?: Record<string, unknown>): void;
}

export interface SyncContext {
  logger: SyncLogger;
  signal?: AbortSignal;
}

export interface ImportAdapter {
  /** Must match a data_sources.slug in the registry. */
  sourceSlug: string;
  /** What this adapter produces. */
  kind: 'geo' | 'places';
  /** Human label used in job logs. */
  label: string;
  fetchNormalized(context: SyncContext): Promise<NormalizedBatch>;
}
