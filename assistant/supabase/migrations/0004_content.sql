-- ============================================================
-- SiamAtlas — 0004_content.sql
-- Events and editorial guides (articles).
-- ============================================================

create table public.events (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique,
  title_th       text not null,
  title_en       text,
  description_th text,
  description_en text,
  place_id       uuid references public.places (id) on delete set null,
  province_id    smallint references public.provinces (id) on delete set null,
  venue          text,
  start_date     date not null,
  end_date       date,
  website_url    text,
  content_source text not null default 'admin'
                 check (content_source in ('admin', 'imported')),
  source_id      uuid references public.data_sources (id) on delete set null,
  external_id    text,
  status         text not null default 'draft'
                 check (status in ('draft', 'published', 'archived')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index events_dates_idx on public.events (start_date desc) where status = 'published';
create index events_province_idx on public.events (province_id) where status = 'published';

create table public.articles (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  title_th    text not null,
  title_en    text,
  excerpt_th  text,
  body_md     text not null,        -- Markdown, sanitized at render time
  cover_url   text,
  tags        jsonb not null default '[]',
  author_id   uuid references auth.users (id) on delete set null,
  status      text not null default 'draft'
              check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index articles_published_idx on public.articles (published_at desc) where status = 'published';
