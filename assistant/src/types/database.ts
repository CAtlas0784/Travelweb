/**
 * Row types mirroring supabase/migrations/0001..0008.
 * Hand-written instead of generated (no linked Supabase project for CLI
 * typegen yet); keep in sync with the migrations. See docs/database.md.
 */

// ---------- profiles ----------
export interface ProfileRow {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  is_admin: boolean;
  created_at: string;
  updated_at: string;
}

// ---------- geo hierarchy ----------
export interface CountryRow {
  id: string; // ISO 3166-1 alpha-2
  slug: string;
  name_en: string;
  name_th: string;
}

export interface RegionRow {
  id: number;
  country_id: string;
  slug: string;
  name_th: string;
  name_en: string;
}

export interface ProvinceRow {
  id: number;
  region_id: number;
  slug: string;
  name_th: string;
  name_en: string;
  center_lat: number | null;
  center_lng: number | null;
  created_at: string;
}

export interface DistrictRow {
  id: string; // DOPA-style 'ppdd'
  province_id: number;
  slug: string;
  name_th: string;
  name_en: string | null;
  center_lat: number | null;
  center_lng: number | null;
  created_at: string;
}

export interface SubdistrictRow {
  id: string; // DOPA-style 'ppddtt'
  district_id: string;
  name_th: string;
  name_en: string | null;
  zip_code: string | null;
  created_at: string;
}

// ---------- taxonomy & sources ----------
export interface CategoryRow {
  id: string;
  slug: string;
  name_th: string;
  name_en: string;
  parent_id: string | null;
  icon: string | null;
  sort_order: number;
  created_at: string;
}

export type DataSourceStatus = 'active' | 'paused' | 'retired';

export interface DataSourceRow {
  id: string;
  slug: string;
  name: string;
  homepage_url: string | null;
  docs_url: string | null;
  license: string;
  attribution: string;
  requires_key: boolean;
  update_frequency: string | null;
  status: DataSourceStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// ---------- places ----------
export type PlaceStatus = 'draft' | 'published' | 'archived';
export type ContentSource = 'admin' | 'imported' | 'mixed';

export interface PlaceRow {
  id: string;
  slug: string;
  name_th: string;
  name_en: string | null;
  description_th: string | null;
  description_en: string | null;
  province_id: number | null;
  district_id: string | null;
  subdistrict_id: string | null;
  lat: number | null;
  lng: number | null;
  address_th: string | null;
  address_en: string | null;
  website_url: string | null;
  phone: string | null;
  opening_hours: unknown | null;
  admission: string | null;
  price_level: number | null;
  status: PlaceStatus;
  content_source: ContentSource;
  featured: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlaceCategoryRow {
  place_id: string;
  category_id: string;
  is_primary: boolean;
}

export interface PlaceMediaRow {
  id: string;
  place_id: string;
  url: string;
  alt: string | null;
  credit: string | null;
  width: number | null;
  height: number | null;
  sort_order: number;
  created_at: string;
}

export type ExternalRecordStatus = 'pending' | 'imported' | 'duplicate' | 'rejected' | 'conflict';

export interface ExternalRecordRow {
  id: string;
  source_id: string;
  external_id: string;
  place_id: string | null;
  raw_payload: unknown;
  status: ExternalRecordStatus;
  retrieved_at: string;
  verified_at: string | null;
}

export interface PlaceSourceRecordRow {
  place_id: string;
  source_id: string;
  external_id: string;
  original_url: string | null;
  license: string | null;
  retrieved_at: string;
  verified_at: string | null;
}

// ---------- events & articles ----------
export interface EventRow {
  id: string;
  slug: string;
  title_th: string;
  title_en: string | null;
  description_th: string | null;
  description_en: string | null;
  place_id: string | null;
  province_id: number | null;
  venue: string | null;
  start_date: string;
  end_date: string | null;
  website_url: string | null;
  content_source: 'admin' | 'imported';
  source_id: string | null;
  external_id: string | null;
  status: PlaceStatus;
  created_at: string;
  updated_at: string;
}

export interface ArticleRow {
  id: string;
  slug: string;
  title_th: string;
  title_en: string | null;
  excerpt_th: string | null;
  body_md: string;
  cover_url: string | null;
  tags: unknown;
  author_id: string | null;
  status: PlaceStatus;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

// ---------- user content ----------
export interface FavoriteRow {
  user_id: string;
  place_id: string;
  created_at: string;
}

export interface CollectionRow {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface CollectionPlaceRow {
  collection_id: string;
  place_id: string;
  note: string | null;
  sort_order: number;
  added_at: string;
}

export interface UserPreferenceRow {
  user_id: string;
  locale: 'th' | 'en';
  updated_at: string;
}

// ---------- sync ----------
export type SyncJobType = 'full' | 'incremental' | 'test';
export type SyncJobStatus = 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled';

export interface SyncJobRow {
  id: string;
  source_id: string;
  job_type: SyncJobType;
  status: SyncJobStatus;
  stats: Record<string, unknown>;
  error: string | null;
  started_at: string | null;
  finished_at: string | null;
  triggered_by: string | null;
  created_at: string;
}

export interface SyncLogRow {
  id: string;
  job_id: string;
  level: 'info' | 'warn' | 'error';
  message: string;
  context: Record<string, unknown> | null;
  created_at: string;
}
