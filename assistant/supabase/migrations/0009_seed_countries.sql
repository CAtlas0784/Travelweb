-- ============================================================
-- SiamAtlas — 0009_seed_countries.sql
-- Country roots for the geo hierarchy. Regions/provinces/districts/
-- subdistricts are seeded from verified open datasets by the sync
-- runner (Phase 3) rather than hand-written lists, so every record
-- carries provenance. ISO 3166-1 codes are unambiguous facts.
-- ============================================================

insert into public.countries (id, slug, name_en, name_th)
values
  ('TH', 'thailand', 'Thailand', 'ไทย'),
  ('LA', 'laos', 'Laos', 'ลาว'),
  ('MM', 'myanmar', 'Myanmar', 'เมียนมา'),
  ('KH', 'cambodia', 'Cambodia', 'กัมพูชา'),
  ('MY', 'malaysia', 'Malaysia', 'มาเลเซีย')
on conflict (id) do nothing;
