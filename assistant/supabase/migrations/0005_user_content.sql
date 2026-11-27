-- ============================================================
-- SiamAtlas — 0005_user_content.sql
-- Per-user content: favorites, collections, preferences.
-- All owner-scoped by RLS (0007).
-- ============================================================

create table public.favorites (
  user_id    uuid not null references auth.users (id) on delete cascade,
  place_id   uuid not null references public.places (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, place_id)
);

create table public.collections (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  description text,
  is_public   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.collection_places (
  collection_id uuid not null references public.collections (id) on delete cascade,
  place_id      uuid not null references public.places (id) on delete cascade,
  note          text,
  sort_order    integer not null default 0,
  added_at      timestamptz not null default now(),
  primary key (collection_id, place_id)
);

create table public.user_preferences (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  locale     text not null default 'th' check (locale in ('th', 'en')),
  updated_at timestamptz not null default now()
);
