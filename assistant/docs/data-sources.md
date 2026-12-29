# Data Sources — verification, licensing, refresh

All integration decisions below were verified against the live sources on **2026-11-27**.
Nothing in this project assumes a source works — each one was downloaded, profiled, and
normalized through its adapter. Evidence trail: `docs/PROJECT_DIRECTION_AUDIT.md` §6 and the
committed normalizers.

## Integrated (active)

### 1. TAT Open Data Catalog — tourist attractions
- **Homepage:** https://datacatalog.tat.or.th (CKAN)
- **Dataset:** https://datacatalog.tat.or.th/dataset/tourist-attraction
- **License:** "Open Data Common" (Open Data Commons) — attribution required; rendered on
  every place page, in the footer, and on `/about`.
- **Verified contents:** 8,634 attraction records; all 77 provinces present; bilingual
  names/descriptions; coordinates as free text in `ATT_LOCATION` ("lat, lng"); official
  category labels (`ATT_CATEGORY_LABEL`/`ATT_TYPE_LABEL`) → 3 root categories + 53 typed
  subcategories (56 total taxonomy rows); no image fields exist — the app ships empty image
  arrays rather than stock photos.
- **Access pattern:** `package_show` resolves the JSON resource dynamically (never
  hardcoded), then a bounded download (120 MB cap, 120 s timeout) is parsed and normalized.
- **Update cadence:** yearly (per CKAN metadata; last dataset update 2026-06-12 at
  verification time).
- **Data quality handling:** several fields are not reliably typed in the export (e.g.
  numeric `ATT_FEE_*`); the normalizer coerces defensively and drops fields it cannot
  interpret instead of guessing. Province names are matched to the geography dataset with
  whitespace-normalized Thai name comparison — 0 unmatched at the current snapshot.
- **Units in the app:** place records keep only the ~20 normalized fields defined in
  `lib/data-sources/types.ts`; raw payloads are NOT retained (no staging store in this
  architecture — the earlier database era kept raw JSONB, preserved in git history).

### 2. thailand-geography-data / thailand-geography-json
- **Homepage:** https://github.com/thailand-geography-data/thailand-geography-json (MIT)
- **Verified contents:** 6 regions, 77 provinces, 928 districts with standard Thai codes,
  Thai + English names; regions cross-reference provinces by code.
- **Used for:** the entire geo hierarchy behind URLs, filters, province pages, and the
  province-name resolution for TAT records. Slugs are kebab-case from the **English** names
  (no fabricated transliterations of Thai names).
- **Subdistricts** (7,436) exist upstream but are intentionally not loaded — no current UI
  needs them; they are one fetch away for future features.

## Integrated (active — imagery & photos)

| Source | Role | Terms | How it is used |
|---|---|---|---|
| Esri World Imagery tiles | Satellite basemap on /map + homepage wheel-zoom | Free with attribution for non-commercial apps, no API key (verified 2026-11-28) | Streamed per view, never stored; attributed in-viewport, footer, and here |
| Wikimedia Commons photos | Place photographs in cards/detail pages | Per-file CC license, no API key | Fetched at dataset build (`npm run data:images`) by **exact-title search** — the file title must contain the place's full name; per-file author + license travel in the image credit and are rendered on the place page. Places without a relevant file stay imageless. |

## Documented, not integrated (paused)

| Source | Status | Why paused | Integration path |
|---|---|---|---|
| TAT Data API (`tatdataapi.io`) | paused | Requires developer registration (tourismthailand.org/developer); no key in repo | Register, add key via env var, implement a `SourceProvider` with request-time fetch + `revalidate` caching (small responses; snapshot pipeline not needed) |
| data.go.th (DGA national portal) | paused | 651 tourism datasets but heterogeneous per-province schemas; needs per-dataset normalizers | CKAN `package_search` verified working 2026-11-27; treat as enrichment provider (fill gaps for provinces/categories TAT covers thinly) |
| OpenStreetMap Overpass | paused | ODbL attribution + fair-use policies; TAT already covers coordinates | Overpass query for tourism POIs in provinces with sparse TAT coverage; attribute © OpenStreetMap contributors |
| Wikidata SPARQL | paused | CC0 (restriction-free) but sparse Thai tourism coverage | Enrichment: images + external ids; CC0 means no attribution obligation (still attributed for transparency) |

## Compliance rules (enforced by design)

1. No scraping of non-open sites; only CKAN action APIs and raw GitHub dataset files are used.
2. No authentication is bypassed; keyed sources stay paused until legitimately registered.
3. Rate limits: the nightly check is one small catalog request; the file itself is downloaded
   about once a year — far below any documented limit; request-time providers (future) must set timeouts and cache.
4. Attribution is part of the data contract: `data_sources` rows carry license + attribution
   strings that the UI renders verbatim on place pages and `/about`.
5. Missing data stays missing — no interpolation of hours, prices, coordinates, or names.

## Refresh process

```bash
npm run data:refresh
# → re-downloads both sources, re-normalizes, rewrites:
#   src/data/geo.json        (~110 KB, plain)
#   src/data/places.json.gz  (~3.5 MB, gzip -9)
```

Places are merged, not overwritten (`merge-places.ts`): photos, summaries and page addresses of
known places are kept. If TAT is unreachable, or its file is empty or over 10% shorter than ours,
the snapshot stays as it is. `.github/workflows/enrich-photos.yml` runs the same check every night
(`npm run data:check`) and only downloads the file when the catalog says it changed.

**When to expect an update:** probably June. The catalog said 2026-06-12, and TAT's stays and events
files were last updated on 2026-06-07 and 2026-06-11. That is one year's evidence, not a published
schedule; the newest place record in the file itself is dated 2025-06-20 (Thailand time).

## Stays and events (added December 2026)

```bash
npm run data:stays    # → src/data/stays.json.gz  (~470 KB)
npm run data:events   # → src/data/events.json    (~95 KB)
```

- **Stays**: `ACC_STATUS` 1 is open, 2 temporarily closed, 3 and 4 are records TAT marked as
  duplicates (read from their remarks). Kept: status 1, updated since 2024, rate ≥ 150 baht.
- **Events**: the TAT file was last refreshed in June 2026 and held only 6 activities still to
  come, so other dated events come from the live sources below and `src/data/events-curated.json`, entered by hand. Every
  entry needs `url` (the page the date was read from) and `checkedAt`. Do not add an event
  whose date you could not read on a page.
- **Yearly events** (held in ≥ 3 years, last in 2025 or later) show a month only.

## Live events and weekly markets (added 23 December 2026)

No AI and no keys. `.github/workflows/update-events.yml` runs both scripts four times a day, runs the
event tests on the result, and pushes (which deploys).

| Source | How | Notes |
|---|---|---|
| Ministry of Culture calendar | `calendar.m-culture.go.th/api/events` (documented public API) | Often gives HTTP 522 to servers abroad (seen from Vercel and GitHub), so the job tries 4 times and otherwise keeps the last list |
| Thailand Festival (TAT) | `thailandfestival.org/api/blogs`, the list its own page loads; this month and the next five | Every province, small local events included. Undocumented, so its format may change: the job then keeps the last list |
| All Thai Event | sitemap → schema.org `Event` data on each page, 700 ms apart | Facts only (name, dates, venue, province); no text or posters; links back |
| Eventpop | public search endpoint, about 19 search words | Facts and lowest price only; needs a search word, so coverage is not complete |
| Provincial PR offices (`*.prd.go.th`) | headlines on two pages of each office's site | `province-news.ts` keeps a headline only if it names an event and gives dates. If the dates are only in the article, they must follow "ระหว่างวันที่" and include the year. Kept until the event ends |
| OpenStreetMap | one Overpass query for named markets with `opening_hours` | ODbL: "© OpenStreetMap contributors" is shown on the page |
| TAT places | opening text already in our snapshot | `src/lib/markets/hours.ts` reads the Thai weekdays |

- `npm run data:events:live` → `src/data/events-live.json`. A source that fails, or suddenly
  returns under half of what it had, keeps its previous list.
- `merge-events.ts` joins duplicates by province, dates and name; the Ministry wins, then Thailand Festival, All
  Thai Event, Eventpop, `events-curated.json`, TAT.
- `npm run data:markets` → `src/data/markets.json`. Text that cannot be read with confidence
  ("first Sunday of the month", "closed temporarily") is skipped, not guessed.
