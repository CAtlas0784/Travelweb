# SiamAtlas — Thailand Discovery Platform

A nationwide, dynamic discovery website for places across Thailand, powered by verified open
data. Places, categories, regions, and provinces are normalized from independent sources into
one interface — with per-record source attribution.

**Architecture (deliberate):** no database, no SQL, no user accounts, no AI. The data layer is
a provider pipeline that writes a committed snapshot; the app reads it in memory. Designed to
deploy on Vercel's free tier.

- **Data:** 8,634 places across all 77 Thai provinces (Tourism Authority of Thailand Open Data
  Catalog, "Open Data Common" license) + the full administrative hierarchy from
  thailand-geography-data (MIT).
- **Stack:** Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind CSS v4 ·
  shadcn-style components · Zod · Vitest · Playwright · Leaflet/OpenStreetMap.

## Pages

| Route | Purpose |
|---|---|
| `/` | Nationwide homepage: live counts, most complete records, recent updates, categories, regions, source cards |
| `/explore` | Place listing with keyword search, category/region/province filters, sorting, pagination |
| `/places/[slug]` | Detail page: description, practical info, coordinates, **source attribution**, related places |
| `/regions` | Region → province overview with place counts |
| `/provinces/[slug]` | Province page: districts, places |
| `/categories` | Official category taxonomy (root + source-typed subcategories) |
| `/search` | Keyword search results |
| `/map` | Leaflet map of records with coordinates (OSM tiles, attributed) |
| `/about` | How it works, data sources, licenses, known limitations |

Public API: `GET /api/places`, `/api/places/[slug]`, `/api/categories`, `/api/regions`,
`/api/provinces`, `/api/search`, `/api/sources`, `/api/health`.

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000
```

The committed snapshot (`src/data/*.json.gz`) is all the app needs — no environment variables,
no services. To rebuild the snapshot from the live sources:

```bash
npm run data:refresh # downloads + normalizes TAT + geography datasets (~2 min)
```

## Tests

```bash
npm run build       # production build first (e2e runs against it)
npm run test        # Vitest: normalizers, provider pipeline, store queries
npm run test:e2e    # Playwright: pages, filters, attribution, APIs (desktop + mobile)
npx tsc --noEmit    # strict typecheck
npm run lint        # ESLint
```

## Deploying to Vercel

Import the repository into Vercel — no environment variables are required. The snapshot ships
with the deployment; runtime uses no writable filesystem, no background jobs, and no paid
services. See [docs/deployment.md](docs/deployment.md) for the full guide and free-tier notes.

## Documentation

- [docs/PROJECT_RESTRUCTURE.md](docs/PROJECT_RESTRUCTURE.md) — audit + migration from the
  database-backed architecture (and [PROJECT_DIRECTION_AUDIT.md](docs/PROJECT_DIRECTION_AUDIT.md)
  for the original data-source verification evidence)
- [docs/architecture.md](docs/architecture.md) — provider layer, snapshot store, rendering
- [docs/data-sources.md](docs/data-sources.md) — sources, licensing, refresh process
- [docs/deployment.md](docs/deployment.md) — local setup + Vercel
- [docs/FUTURE_FEATURES.md](docs/FUTURE_FEATURES.md) — accounts, database, admin, AI (documented, not implemented)

## Honesty policy

Fields the sources do not provide stay unknown — opening hours, admission, and coordinates are
never invented. Unknown slugs/pages render explicit empty states. Estimated or missing facts
are labeled as such on every page.
