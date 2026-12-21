# SiamAtlas — Thailand Discovery Platform

A nationwide discovery website for places across Thailand, powered by verified open data.
Places, categories, regions, and provinces are normalized from independent sources into one
interface — with per-record source attribution — and shown in a bright, friendly "Sunny Trail"
look taken from the project presentation (sky gradient, coral pill headings, orange pill buttons,
polaroid place cards).

**Architecture (deliberate):** no database, no SQL, no user accounts, no generative AI. The data
layer is a provider pipeline that writes a committed snapshot; the app reads it in memory.
Designed to deploy on Vercel's free tier. The "recommend me a place" feature is a transparent,
rule-based matcher (not an LLM) — see `src/lib/recommend.ts`.

- **Data:** about 8,200 distinct places across all 77 Thai provinces (Tourism Authority of
  Thailand Open Data Catalog, "Open Data Common" license) + the full administrative hierarchy
  from thailand-geography-data (MIT). Records that list the same place twice are detected and
  hidden from lists (`src/lib/data-sources/dedupe.ts`); they stay reachable by their own URL.
- **Photos and summaries:** the TAT catalog has no photos. Real, freely-licensed photos (with
  author + license credit) and Wikipedia summaries are added from Wikimedia Commons / Wikipedia by
  geo-search around each place's coordinates. **Coverage is partial** — as of 2026-12-21 about a quarter
  of places (~2,000 of 8,634 records) have a photo and ~650 a Wikipedia summary; the rest show a
  locator map instead. A photo is kept only if
  the file itself (title, description, Commons categories) names the place — being geotagged nearby
  is not enough — and a photo attached to several unrelated places is removed (`image-clean.ts`):
  no photo beats a wrong one. `scripts/prune-images.ts` re-checks existing photos against this rule.
- **Stack:** Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind CSS v4 ·
  shadcn-style components · Zod · Vitest · Playwright · Leaflet/OpenStreetMap.

## Pages

| Route | Purpose |
|---|---|
| `/` | Homepage: real map with photo pins and a preview card, theme picker, recommended places (real photo + full description), source cards |
| `/recommend` | "Tell us what you like" — free-text request (themes, province, region) → matching real places with the reasons they matched |
| `/explore` | Place listing with keyword search, category/region/province filters, sorting, pagination |
| `/places/[slug]` | Detail page: photo gallery with credits, description, Wikipedia summary (when matched), practical info, coordinates, **source attribution**, nearby places |
| `/regions` | Region → province overview with place counts |
| `/provinces/[slug]` | Province page: districts, places |
| `/categories` | Official category taxonomy (root + source-typed subcategories) |
| `/search` | Keyword search results |
| `/map` | Leaflet map of records with coordinates (OSM tiles, attributed) |
| `/about` | How it works, data sources, licenses, known limitations |

Public API: `GET /api/places`, `/api/places/[slug]`, `/api/featured`, `/api/categories`,
`/api/regions`, `/api/provinces`, `/api/search`, `/api/sources`, `/api/health`.

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000
```

The committed snapshot (`src/data/*.json.gz`) is all the app needs — no environment variables,
no services. To rebuild or enrich the snapshot:

```bash
npm run data:refresh                 # download + normalize TAT + geography datasets (~2 min)
npm run data:enrich                  # add Wikimedia photos + Wikipedia summaries (slow, resumable)
npm run data:enrich -- --sample 20   # dry run on 20 random places, writes nothing
node --import tsx scripts/clean-images.ts   # drop photos shared by unrelated places
node --import tsx scripts/prune-images.ts   # drop photos whose file does not name the place (slow, ~10 min)
```

### Automated photo enrichment

`.github/workflows/enrich-photos.yml` runs `npm run data:enrich` on GitHub every night from
00:00 to 12:00 Thailand time (GitHub caps one job at 6 hours, so each run starts the next; resumable) and commits the updated `places.json.gz` back, which triggers a
Vercel deploy. Wikimedia throttles anonymous clients, so progress is slow by design; if a run
finds nothing new it commits nothing. Disable it from the repository's Actions tab.

## Tests

```bash
npm run build       # production build first (e2e runs against it)
npm run test        # Vitest: normalizers, provider pipeline, store queries, dedupe
npm run test:e2e    # Playwright: pages, filters, attribution, APIs (desktop + mobile)
npx tsc --noEmit    # strict typecheck
npm run lint        # ESLint
```

## Deploying to Vercel

Import the repository into Vercel — no environment variables are required. The snapshot ships
with the deployment; runtime uses no writable filesystem, no background jobs, and no paid
services. Photos are loaded by visitors' browsers directly from Wikimedia (hotlinked), which can
be slow or throttled under heavy traffic; mirroring them into the app is a future improvement.
See [docs/deployment.md](docs/deployment.md) for the full guide and free-tier notes.

## Documentation

- [DESIGN.md](DESIGN.md) — the "Sunny Trail" visual system (colors, type, shapes, scenery)
- [docs/PROJECT_RESTRUCTURE.md](docs/PROJECT_RESTRUCTURE.md) — audit + migration from the
  database-backed architecture (and [PROJECT_DIRECTION_AUDIT.md](docs/PROJECT_DIRECTION_AUDIT.md)
  for the original data-source verification evidence)
- [docs/architecture.md](docs/architecture.md) — provider layer, snapshot store, rendering
- [docs/data-sources.md](docs/data-sources.md) — sources, licensing, refresh process
- [docs/deployment.md](docs/deployment.md) — local setup + Vercel
- [docs/FUTURE_FEATURES.md](docs/FUTURE_FEATURES.md) — accounts, database, admin, AI chat (documented, not implemented)

## Known limitations

- About three quarters of places still have no photo (the open dataset has none; Wikimedia covers
  mainly notable places). A photo can still appear on two nearby places (within 3 km).
- The dataset is an open-data snapshot and can be out of date; newly opened venues (cafés, new
  attractions) are not included.
- `/recommend` matches stated preferences against existing records; it does not generate text.

## Honesty policy

Fields the sources do not provide stay unknown — opening hours, admission, and coordinates are
never invented. Unknown slugs/pages render explicit empty states. Estimated or missing facts
are labeled as such on every page.
