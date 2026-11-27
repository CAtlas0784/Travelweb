-- ============================================================
-- SiamAtlas (Thailand Discovery Platform) — 0001_profiles.sql
-- User profiles. Created automatically on auth signup (trigger in 0008).
-- ============================================================

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url   text,
  is_admin     boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on column public.profiles.is_admin is
  'Content-administration flag. Only settable via service-role/SQL (no client
   update policy); checked by the is_admin() helper for RLS and API guards.';
