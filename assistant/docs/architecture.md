# Architecture — SiamAtlas (database-free discovery platform)

## 1. Layer diagram

```
Browser (React client components)
    │
Next.js App Router (Server Components for data pages)
    │
┌───┴────────────────────────────────────────────┐
│ src/lib/data-sources/store.ts                  │
│ In-memory query engine over the snapshot:      │
│ listPlaces / getPlaceBySlug / geo + taxonomy   │
└───┬────────────────────────────────────────────┘
    │ src/data/geo.json + places.json.gz (committed)
┌───┴────────────────────────────────────────────┐
│ scripts/build-dataset.ts (npm run data:refresh)│
│ Provider pipeline (build-time ETL)             │
│   ├── providers/tat-catalog.ts    (CKAN + bulk JSON)
│   ├── providers/thai-geography.ts (regions/provinces/districts)
│   ├── adapters/ckan.ts            (package_show + bounded downloads)
│   └── normalizers/text.ts         (HTML strip, slugs, coords)
└────────────────────────────────────────────────┘
        │  at refresh time
        ▼
External open-data APIs (TAT catalog, GitHub datasets)
```

Public API route handlers (`/api/places` etc.) read the same store; nothing in the request
path touches the network.

## 2. Why a build-time snapshot

The primary source is a 32 MB bulk dataset. Fetching it per render is incompatible with
Vercel Free (function CPU/timeout/memory limits, Data-Cache entry size) and abusive toward
the provider. The provider layer therefore runs at **build/refresh time** (`npm run
data:refresh`), and the normalized result ships as a committed, gzipped snapshot with:

- per-record provenance (`sourceSlug`, `lastUpdated`, `dataStatus`),
- dataset-level license + attribution (rendered on place pages and `/about`),
- stats including `generatedAt` and provider failures (a failed TAT fetch produces an
  honestly empty places snapshot, not stale fake data).

The provider interface (`SourceProvider` in `lib/data-sources/types.ts`) is also usable for
request-time providers: small APIs can be fetched inside route handlers with Next.js `fetch`
caching (`revalidate`) and Zod response validation. The boundary between "snapshot source"
and "live source" is a per-provider decision documented in data-sources.md.

## 3. Store design

`store.ts` loads `places.json.gz` once per server process (fs + Node `zlib`; the file is
included in the serverless bundle via `outputFileTracingIncludes`), then builds indexes:

- `bySlug`, `byProvince`, `byCategory` (place ids deduplicated across root/child categories),
- geo indexes (regions → provinces → districts) and `sourcesBySlug` for provenance joins.

Queries are pure functions over the snapshot: search (Thai/English name substring),
category/region/province filters, deterministic sorting (`relevance` = record completeness
score with a stable tiebreak, `newest`, `name` via Thai locale), pagination with clamped
bounds, related places (same primary category or province, most complete first).

Because queries are pure, the unit tests run against the real committed dataset — the same
bytes production serves.

## 4. Rendering model

- Static: `/`, `/about`, `/categories`, `/regions`, `/map` shell.
- Dynamic: `/explore`, `/search` (searchParams), `/places/[slug]`, `/provinces/[slug]` (params).
- `cacheComponents` is disabled deliberately: the classic model keeps every dynamic page
  functional without Suspense/cache gymnastics, and CDN-level caching of API responses
  (`s-maxage` + `stale-while-revalidate`) covers the performance needs of a dataset that
  changes only on refresh.

## 5. Security posture

- No secrets exist: there are no API keys, no service credentials, nothing to leak.
- All API inputs validated with Zod (`lib/validation/schemas.ts`); malformed requests get
  structured `{error: {code, message}}` responses.
- Public endpoints are IP rate-limited (`lib/security/rate-limit.ts`, in-memory sliding
  window — single-instance scope, documented).
- External images are rendered as plain `<img>` (arbitrary open-data hosts; next/image remote
  patterns cannot be enumerated) with `loading="lazy"`; URLs are http(s)-validated at
  ingestion and length-capped.
- Markdown (descriptions, future guides) renders through react-markdown **without** raw-HTML
  passthrough — injected markup stays inert text.
- Map tiles come from OpenStreetMap with required attribution shown; the map degrades to a
  working Explore page if tile fetches fail.

## 6. Future storage integration boundary

The store's exported functions (`listPlaces`, `getPlaceBySlug`, geo/taxonomy/count queries)
are the contract a database-backed store would implement. The provider types and normalizers
are storage-agnostic. See docs/FUTURE_FEATURES.md and the preserved database-era design in
git history (commit `be872a7`).
