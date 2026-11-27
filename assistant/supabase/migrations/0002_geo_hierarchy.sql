-- ============================================================
-- SiamAtlas — 0002_geo_hierarchy.sql
-- Thailand administrative hierarchy, structured to extend to other
-- countries later: every level hangs below a country record.
--
-- Region IDs follow the common six-region geographic grouping used by
-- Thai academic/government references. Province IDs follow the standard
-- Thai province codes (1-77 + special identifiers). District and
-- subdistrict IDs use DOPA-style codes (pp + dd / pp + dd + tt).
-- ============================================================

create table public.countries (
  id       text primary key,      -- ISO 3166-1 alpha-2, e.g. 'TH'
  slug     text not null unique,
  name_en  text not null,
  name_th  text not null
);

create table public.regions (
  id         smallint primary key,
  country_id text not null references public.countries (id) on delete cascade,
  slug       text not null unique,
  name_th    text not null,
  name_en    text not null
);

create table public.provinces (
  id          smallint primary key,   -- standard Thai province code
  region_id   smallint not null references public.regions (id) on delete restrict,
  slug        text not null unique,
  name_th     text not null,
  name_en     text not null,
  center_lat  double precision,
  center_lng  double precision,
  created_at  timestamptz not null default now()
);

create table public.districts (
  id          text primary key,       -- DOPA-style code 'ppdd'
  province_id smallint not null references public.provinces (id) on delete cascade,
  slug        text not null unique,
  name_th     text not null,
  name_en     text,
  center_lat  double precision,
  center_lng  double precision,
  created_at  timestamptz not null default now()
);

create table public.subdistricts (
  id          text primary key,       -- DOPA-style code 'ppddtt'
  district_id text not null references public.districts (id) on delete cascade,
  name_th     text not null,
  name_en     text,
  zip_code    text,
  created_at  timestamptz not null default now()
);

create index provinces_region_idx on public.provinces (region_id);
create index districts_province_idx on public.districts (province_id);
create index subdistricts_district_idx on public.subdistricts (district_id);

comment on table public.countries is
  'Country root of the geo hierarchy so new countries do not require schema changes.';
