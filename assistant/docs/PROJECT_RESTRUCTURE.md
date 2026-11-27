# Project Restructure Audit — Supabase-era → Database-Free Discovery Website

**Date:** 2026-11-27
**Trigger:** Re-scope to a database-free, auth-free, AI-free nationwide discovery website deployable on Vercel Free.
**Scope:** 78 project files (56 TS/TSX sources, 9 SQL migrations, 1 script).
**Predecessor audit:** [PROJECT_DIRECTION_AUDIT.md](./PROJECT_DIRECTION_AUDIT.md) (AI-assistant → Supabase-era migration; superseded by this document for architecture, retained for data-source verification evidence §6).

---

## 1. Existing Architecture (before this restructure)

The app currently follows a **database-backed** architecture:

- **Supabase PostgreSQL** with 9 SQL migrations (geo hierarchy, places, provenance, events/articles, user content, sync jobs, RLS, functions).
- **Supabase Auth** (email/password) with cookie sessions via `@supabase/ssr`, middleware guards, and protected `(account)` routes.
- **Sync-based ingestion**: server-side runners (`lib/data-sources/sync-runner.ts`) persist normalized provider data into Postgres; admin-only trigger route; CLI scripts (`sync:geo`, `sync:tat`).
- **Query layer** (`lib/places/queries.ts`) reads through RLS with SupabaseJS nested joins.
- UI: Next.js App Router, Tailwind v4 tokens, shadcn-style primitives, Leaflet map, streaming-ready header/nav.

Provider research and adapters from the previous phase remain valid and verified:

| Source | Status | Evidence |
|---|---|---|
| TAT Open Data Catalog (`datacatalog.tat.or.th`, CKAN) | ✅ downloaded + profiled: 8,634 attraction records, 77 provinces, coordinates in `ATT_LOCATION`, 3 root categories, bilingual | 32 MB JSON profiled field-by-field |
| thailand-geography-data/thailand-geography-json (MIT) | ✅ downloaded + profiled: 6 regions / 77 provinces / 928 districts / 7,436 subdistricts with standard codes | JSON inspected |
| data.go.th, TAT Data API, OSM Overpass, Wikidata | documented; not integrated | audit §6 |

## 2. Dependency Inventory

**Supabase dependencies (all removed in Phase 2):**

| Path | Role |
|---|---|
| `lib/supabase/client.ts`, `lib/supabase/server.ts` | browser + server clients |
| `lib/auth/session.ts` | `requireUser()` / `getReadClient()` |
| `middleware.ts` | session refresh + route guards |
| `providers/auth-provider.tsx` | client session context |
| `app/(auth)/*`, `app/auth/callback` | login/register/confirmation pages |
| `app/(account)/*`, `components/account/*` | favorites/collections/settings |
| `app/api/favorites`, `api/collections`, `api/account` | owner-scoped APIs |
| `lib/data-sources/sync-runner.ts`, `scripts/sync.ts`, `app/api/admin/sync` | DB persistence pipeline |
| `supabase/migrations/*` (9 files) | schema + RLS + functions |
| `lib/places/queries.ts` | SupabJS nested-join queries |
| `components/places/favorite-button.tsx` | auth-gated UI |
| `config/env.ts` | Supabase env readers |

**AI dependencies:** none remain in code (removed in the previous migration; `@supabase/ssr` was the only runtime auth dependency). No AI packages are installed.

**Package dependencies to remove:** `@supabase/supabase-js`, `@supabase/ssr`.
**Keep:** next, react, tailwind, radix primitives, zod, lucide-react, react-markdown/remark-gfm/rehype-highlight, leaflet/react-leaflet, clsx/tailwind-merge/cva, tsx (script runner), vitest/playwright (testing phase).

## 3. Reusable (kept with minimal or no changes)

| Path | Disposition |
|---|---|
| `app/globals.css` (design tokens), `app/layout.tsx`, `app/not-found.tsx`, `app/error.tsx` | Keep |
| `components/ui/*` (button, input+textarea, label, primitives, dropdown-menu, dialog, select) | Keep |
| `components/layout/site-header.tsx` + `site-footer` | Keep; strip account dropdown + auth buttons |
| `components/places/place-card.tsx`, `explore-filters.tsx`, `map-discovery.tsx` | Keep; rewire data source |
| `components/content/markdown.tsx` | Keep |
| `lib/data-sources/providers/tat-catalog.ts` | Keep — core provider |
| `lib/data-sources/providers/thai-geography.ts` | Keep — geo hierarchy provider |
| `lib/data-sources/adapters/ckan.ts` | Keep |
| `lib/data-sources/normalizers/text.ts` | Keep |
| `lib/data-sources/registry.ts` | Keep; drop DB-upsert framing |
| `lib/data-sources/types.ts` | Rework to the database-free normalized record (brief §5) |
| `lib/errors.ts`, `lib/validation/schemas.ts`, `lib/security/rate-limit.ts` | Keep (trim auth-specific codes) |
| `lib/utils.ts`, `lib/api-client.ts` | Keep (trim account endpoints) |
| `app/(site)/explore`, `places/[slug]`, `regions`, `provinces/[slug]`, `map` pages | Keep; rewire queries |
| `app/(site)/layout.tsx` | Keep |

## 4. Removed

Supabase clients, session/middleware/auth-provider, `(auth)` + `(account)` groups, account APIs, admin/sync APIs + runner, favorites/collections UI+API, `supabase/` migrations folder, `lib/places/queries.ts` (SupabJS-specific), `types/database.ts`, favorite-button, events/guides pages (no content system without DB; documented as future). All are recoverable from git history (`be872a7`).

## 5. Target Architecture (database-free)

```
scripts/build-dataset.ts        build-time ETL: providers → normalize → data/*.json (committed)
lib/data-sources/
  providers/                    verified sources (TAT catalog, thai geography)
  normalizers/                  text/slug/coords helpers
  cache/                        snapshot loader + Next.js fetch-cache guidance
  registry.ts                   source metadata (license, attribution, status)
  store.ts                      in-memory query engine over the snapshot
  types.ts                      normalized records (id, slug, name, category, province,
                                district, lat/lng, images, sourceName, sourceUrl,
                                lastUpdated, attribution, dataStatus)
data/geo.json, data/places.json committed snapshots (refresh: npm run data:refresh)
```

**Why build-time snapshots instead of request-time fetches:** the primary bulk source is a 32 MB dataset; fetching it per render is incompatible with Vercel Free (function timeouts, memory, Data-Cache entry limits) and abusive to the provider. The provider layer runs at build time (or manually via script), and the committed snapshot — with per-record provenance and `generatedAt` — is what the app reads. Request-time `fetch` caching stays the pattern for small future providers (documented). This is ETL from real sources, not a fabricated database: no SQL, no table writes, no persistence layer, and a documented refresh procedure.

## 6. Migration Plan (executed in phases)

1. **Audit** — this document.
2. **Cleanup** — delete Supabase/auth/account/sync surface; drop env vars; `npm uninstall @supabase/*`; app boots with zero credentials.
3. **Data foundation** — `types.ts` normalized record; `scripts/build-dataset.ts` (providers → data/*.json); run it once now against the verified sources; snapshot committed with provenance metadata.
4. **Store** — `lib/data-sources/store.ts`: search/filter/sort/paginate/related/category-tree/geo queries; pure functions (unit-testable).
5. **APIs** — `GET /api/places`, `/api/places/[slug]`, `/api/categories`, `/api/regions`, `/api/provinces`, `/api/search`, `/api/sources`, `/api/health`; Zod-validated params; provider status in `/api/health` + `/api/sources`.
6. **Pages** — homepage, explore (+filters), place detail (+attribution), regions, provinces, categories, search, about/data-sources, map. Remove nonfunctional buttons.
7. **Testing** — Vitest (normalizers, store, filters, provider edge cases), Playwright (home/search/filters/detail/map responsive), typecheck/lint/build green without any env vars.
8. **Docs** — README, deployment (Vercel), architecture, data-sources, FUTURE_FEATURES.md.

## 7. Breaking Changes

- All account/auth routes and pages disappear (no users existed; no data migration needed).
- `/api/places` et al. switch from Supabase-backed to snapshot-backed responses — same shapes where possible.
- `SUPABASE_*` env vars no longer read; `.env.example` emptied to optional vars only.
- Vercel: no Supabase integration; static/ISR-friendly pages; no cron (documented future).

## 8. Risks / Notes

- Snapshot size must stay lean (trim long fields); measure after first build; gzip if needed (Node zlib is built-in).
- TAT refresh is manual/documented (yearly update cadence upstream — acceptable).
- Leaflet + OSM tiles: attribution mandatory; tile usage policy respected (low-traffic demo).
- `middleware` → Next 16 `proxy` rename applied during cleanup (deprecation warning observed).
