-- ============================================================
-- SiamAtlas — 0003_places.sql
-- Content core: categories, data-source registry, places and their
-- media/category joins, plus the provenance chain.
-- ============================================================

-- ---------- categories ----------
create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name_th    text not null,
  name_en    text not null,
  parent_id  uuid references public.categories (id) on delete set null,
  icon       text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index categories_parent_idx on public.categories (parent_id);

-- ---------- data source registry ----------
create table public.data_sources (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique,
  name             text not null,
  homepage_url     text,
  docs_url         text,
  license          text not null,
  attribution      text not null,
  requires_key     boolean not null default false,
  update_frequency text,
  status           text not null default 'active'
                   check (status in ('active', 'paused', 'retired')),
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

comment on table public.data_sources is
  'Registry of content providers. License + attribution strings are rendered
   on place pages and in the footer; integrations must not bypass them.';

-- ---------- places ----------
create table public.places (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique,
  name_th         text not null,
  name_en         text,
  description_th  text,
  description_en  text,
  province_id     smallint references public.provinces (id) on delete set null,
  district_id     text references public.districts (id) on delete set null,
  subdistrict_id  text references public.subdistricts (id) on delete set null,
  lat             double precision,
  lng             double precision,
  address_th      text,
  address_en      text,
  website_url     text,
  phone           text,
  opening_hours   jsonb,                       -- raw or structured; null = unknown
  admission       text,                        -- free-text fee info from source; null = unknown
  price_level     smallint check (price_level between 1 and 4),
  status          text not null default 'draft'
                  check (status in ('draft', 'published', 'archived')),
  content_source  text not null default 'admin'
                  check (content_source in ('admin', 'imported', 'mixed')),
  featured        boolean not null default false,
  deleted_at      timestamptz,                 -- soft delete
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint places_coordinates_check check (
    (lat is null and lng is null)
    or (lat between -90 and 90 and lng between -180 and 180)
  )
);

-- Search support: trigram indexes make ILIKE '%term%' on Thai and English
-- names fast without requiring Thai-aware text tokenization (documented in
-- docs/database.md).
create extension if not exists pg_trgm;
create index places_name_th_trgm_idx on public.places using gin (name_th gin_trgm_ops);
create index places_name_en_trgm_idx on public.places using gin (name_en gin_trgm_ops);
create index places_province_status_idx on public.places (province_id, status) where deleted_at is null;
create index places_featured_idx on public.places (featured, updated_at desc) where deleted_at is null;
create index places_coordinates_idx on public.places (lat, lng) where deleted_at is null;

-- ---------- place_categories (M2M) ----------
create table public.place_categories (
  place_id    uuid not null references public.places (id) on delete cascade,
  category_id uuid not null references public.categories (id) on delete cascade,
  is_primary  boolean not null default false,
  primary key (place_id, category_id)
);

create index place_categories_category_idx on public.place_categories (category_id);

-- ---------- place_media ----------
create table public.place_media (
  id         uuid primary key default gen_random_uuid(),
  place_id   uuid not null references public.places (id) on delete cascade,
  url        text not null,
  alt        text,
  credit     text,
  width      integer,
  height     integer,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index place_media_place_idx on public.place_media (place_id, sort_order);

-- ---------- provenance ----------
-- Staging: raw external records awaiting import/review.
create table public.external_records (
  id           uuid primary key default gen_random_uuid(),
  source_id    uuid not null references public.data_sources (id) on delete restrict,
  external_id  text not null,
  place_id     uuid references public.places (id) on delete set null,
  raw_payload  jsonb not null,
  status       text not null default 'pending'
               check (status in ('pending', 'imported', 'duplicate', 'rejected', 'conflict')),
  retrieved_at timestamptz not null default now(),
  verified_at  timestamptz,
  unique (source_id, external_id)
);

create index external_records_status_idx on public.external_records (status, retrieved_at desc);

-- Published provenance: attribution shown on detail pages.
create table public.place_source_records (
  place_id     uuid not null references public.places (id) on delete cascade,
  source_id    uuid not null references public.data_sources (id) on delete restrict,
  external_id  text not null,
  original_url text,
  license      text,
  retrieved_at timestamptz not null default now(),
  verified_at  timestamptz,
  primary key (place_id, source_id, external_id)
);

create index place_source_records_source_idx on public.place_source_records (source_id);
