-- ============================================================
-- SiamAtlas — 0008_rls.sql
-- Row Level Security for every table.
--
-- Model:
-- - Geo hierarchy + categories + data_sources: readable by everyone
--   (public content + license transparency), writable by admins only.
-- - Places/media/categories-joins/source-records: public read of
--   published, non-deleted rows; admin write; drafts hidden.
-- - events/articles: public read of published; admin write.
-- - favorites/collections/preferences: strictly owner-scoped.
-- - external_records: admin only (staging data, may be messy).
-- - sync_jobs/sync_logs: admin read; server-side runner writes via
--   service role (no client write path exists by design).
-- ============================================================

alter table public.countries          enable row level security;
alter table public.regions            enable row level security;
alter table public.provinces          enable row level security;
alter table public.districts          enable row level security;
alter table public.subdistricts       enable row level security;
alter table public.categories         enable row level security;
alter table public.data_sources       enable row level security;
alter table public.places             enable row level security;
alter table public.place_categories   enable row level security;
alter table public.place_media        enable row level security;
alter table public.external_records   enable row level security;
alter table public.place_source_records enable row level security;
alter table public.events             enable row level security;
alter table public.articles           enable row level security;
alter table public.favorites          enable row level security;
alter table public.collections        enable row level security;
alter table public.collection_places  enable row level security;
alter table public.user_preferences   enable row level security;
alter table public.sync_jobs          enable row level security;
alter table public.sync_logs          enable row level security;

-- ---------- profiles ----------
create policy "profiles_select_own" on public.profiles
  for select using (id = auth.uid() or public.is_admin());
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
-- is_admin is never updatable by the owner: server-side triggers/SQL only.
create policy "profiles_admin_update" on public.profiles
  for update using (public.is_admin()) with check (true);

-- ---------- geo hierarchy + taxonomy (public read, admin write) ----------
create policy "geo_public_read" on public.countries for select using (true);
create policy "geo_admin_write_countries" on public.countries for all using (public.is_admin()) with check (public.is_admin());

create policy "regions_public_read" on public.regions for select using (true);
create policy "regions_admin_write" on public.regions for all using (public.is_admin()) with check (public.is_admin());

create policy "provinces_public_read" on public.provinces for select using (true);
create policy "provinces_admin_write" on public.provinces for all using (public.is_admin()) with check (public.is_admin());

create policy "districts_public_read" on public.districts for select using (true);
create policy "districts_admin_write" on public.districts for all using (public.is_admin()) with check (public.is_admin());

create policy "subdistricts_public_read" on public.subdistricts for select using (true);
create policy "subdistricts_admin_write" on public.subdistricts for all using (public.is_admin()) with check (public.is_admin());

create policy "categories_public_read" on public.categories for select using (true);
create policy "categories_admin_write" on public.categories for all using (public.is_admin()) with check (public.is_admin());

create policy "sources_public_read" on public.data_sources for select using (true);
create policy "sources_admin_write" on public.data_sources for all using (public.is_admin()) with check (public.is_admin());

-- ---------- places ----------
create policy "places_public_read" on public.places
  for select using (status = 'published' and deleted_at is null);
create policy "places_owner_read_drafts" on public.places
  for select using (public.is_admin());
create policy "places_admin_write" on public.places
  for insert with check (public.is_admin());
create policy "places_admin_update" on public.places
  for update using (public.is_admin()) with check (public.is_admin());
create policy "places_admin_delete" on public.places
  for delete using (public.is_admin());

-- ---------- joins/media ----------
create policy "place_categories_public_read" on public.place_categories
  for select using (
    exists (
      select 1 from public.places p
      where p.id = place_id and p.status = 'published' and p.deleted_at is null
    )
  );
create policy "place_categories_admin_write" on public.place_categories
  for all using (public.is_admin()) with check (public.is_admin());

create policy "place_media_public_read" on public.place_media
  for select using (
    exists (
      select 1 from public.places p
      where p.id = place_id and p.status = 'published' and p.deleted_at is null
    )
  );
create policy "place_media_admin_write" on public.place_media
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------- provenance ----------
create policy "source_records_public_read" on public.place_source_records
  for select using (
    exists (
      select 1 from public.places p
      where p.id = place_id and p.status = 'published' and p.deleted_at is null
    )
  );
-- Written by the sync runner via service role; no client write path.
create policy "source_records_admin_read" on public.place_source_records
  for select using (public.is_admin());

create policy "external_records_admin" on public.external_records
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------- events & articles ----------
create policy "events_public_read" on public.events
  for select using (status = 'published');
create policy "events_admin_write" on public.events
  for all using (public.is_admin()) with check (public.is_admin());

create policy "articles_public_read" on public.articles
  for select using (status = 'published');
create policy "articles_admin_write" on public.articles
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------- user content (owner-scoped) ----------
create policy "favorites_owner" on public.favorites
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "collections_owner" on public.collections
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "collections_public_read_shared" on public.collections
  for select using (is_public = true);

create policy "collection_places_owner" on public.collection_places
  for all using (
    exists (
      select 1 from public.collections c
      where c.id = collection_id and c.user_id = auth.uid()
    )
  );
create policy "collection_places_public_read" on public.collection_places
  for select using (
    exists (
      select 1 from public.collections c
      where c.id = collection_id and c.is_public = true
    )
  );

create policy "preferences_owner" on public.user_preferences
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- sync (admin read; service-role writes bypass RLS) ----------
create policy "sync_jobs_admin_read" on public.sync_jobs
  for select using (public.is_admin());
create policy "sync_logs_admin_read" on public.sync_logs
  for select using (public.is_admin());

-- ---------- grants ----------
grant usage on schema public to anon, authenticated;

grant select on public.countries, public.regions, public.provinces,
  public.districts, public.subdistricts, public.categories, public.data_sources,
  public.places, public.place_categories, public.place_media,
  public.place_source_records, public.events, public.articles
  to anon, authenticated;

grant select, insert, update, delete on public.favorites,
  public.collections, public.collection_places, public.user_preferences
  to authenticated;

grant select, update on public.profiles to authenticated;
grant select on public.external_records, public.sync_jobs, public.sync_logs to authenticated;
