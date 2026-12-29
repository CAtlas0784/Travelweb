# SiamAtlas — plan a Thailand trip that fits your budget

**https://siamatlas.vercel.app**

Say where, when and how much; get a finished trip: a day-by-day plan, a stay, the festivals on
those dates, and a total budget, on one page you can send to friends as a link. Search engines
answer one question at a time — this hands over the assembled trip, with a source for every fact.

**Architecture (deliberate):** no database and no user accounts. A provider pipeline writes
committed snapshots that the app reads in memory, and a trip lives entirely in its URL. Runs on
Vercel's free tier. An optional AI helper (DeepSeek) can rearrange a plan among real places; it
cannot add places or do the budget, and the site works fully without it.

- **Data:** about 8,200 distinct places across all 77 Thai provinces (Tourism Authority of
  Thailand Open Data Catalog, "Open Data Common" license) + the full administrative hierarchy
  from thailand-geography-data (MIT). Records that list the same place twice are detected and
  hidden from lists (`src/lib/data-sources/dedupe.ts`); they stay reachable by their own URL.
- **Stays:** 8,764 open properties from TAT's accommodation catalog with a reference price range
  (what each property reported, not a live rate).
- **Events update themselves, without AI:** a GitHub Action reads the Ministry of Culture's
  public API, the Tourism Authority's Thailand Festival calendar, All Thai Event, Eventpop and 76
  provincial public-relations offices four times a day. Those offices post the local events they also announce on Facebook.
  Duplicates are merged, courses and trade fairs are left out, and every event links to its
  source. ~200 yearly events from TAT's history are labelled as unconfirmed.
- **Walking streets and weekly markets:** ~240 places with readable opening days (TAT and
  OpenStreetMap). "Open now" is worked out from the clock, not reported by the market.
- **Photos and summaries:** the TAT catalog has no photos. Real, freely-licensed photos (with
  author + license credit) and Wikipedia summaries are added from Wikimedia Commons / Wikipedia by
  geo-search around each place's coordinates. **Coverage is partial** — as of 2026-12-22, 1,060
  of 8,634 records have a photo and ~650 a Wikipedia summary; the rest show a
  locator map instead. A photo is kept only if
  the file itself (title, description, Commons categories) names the place — being geotagged nearby
  is not enough — and a photo attached to several unrelated places is removed (`image-clean.ts`):
  no photo beats a wrong one. `scripts/prune-images.ts` re-checks existing photos against this rule.
- **Stack:** Next.js 16 (App Router) · React 19 · TypeScript strict · Tailwind CSS v4 ·
  shadcn-style components · Zod · Vitest · Playwright · Leaflet/OpenStreetMap.

## Pages

| Route | Purpose |
|---|---|
| `/` | Homepage: plan button, upcoming events, map of every place (more pins as you zoom), themes |
| `/plan` | **Trip planner**: province, dates, people, budget, styles → daily plan, map, stay, events, budget; swap or remove stops; share, save, print; optional AI helper |
| `/events` | Upcoming events with a countdown, by month, province and kind; finished ones disappear on their own |
| `/events/markets` | Walking streets, night and weekend markets open today or any day this week, by province |
| `/stays` | Stays by province and price, or near the visitor (location asked on click, rounded, never stored) |
| `/recommend` | "Tell us what you like" — free-text request → matching real places with the reasons they matched |
| `/explore` | Place listing with keyword search, category/region/province filters, sorting, pagination |
| `/places/[slug]` | Detail page: photo gallery with credits, description, Wikipedia summary (when matched), practical info, coordinates, **source attribution**, nearby places |
| `/regions` | Region → province overview with place counts |
| `/provinces/[slug]` | Province page: districts, places |
| `/categories` | Official category taxonomy (root + source-typed subcategories) |
| `/search` | Keyword search results |
| `/map` | Leaflet map of records with coordinates (OSM tiles, attributed) |
| `/about` | How it works, data sources, licenses, known limitations |

Public API: `GET /api/places`, `/api/places/[slug]`, `/api/featured`, `/api/map-points`, `/api/categories`,
`/api/regions`, `/api/provinces`, `/api/search`, `/api/sources`, `/api/health`; `POST /api/stays/near`, `/api/trip-ai`.

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000
```

The committed snapshot (`src/data/*.json.gz`) is all the app needs — no environment variables,
no services. To rebuild or enrich the snapshot:

```bash
npm run data:refresh                 # download geography + TAT places, keeping the photos found (~2 min)
npm run data:check                   # the same for places, only if TAT's catalog changed (runs every night)
npm run data:stays                   # rebuild accommodation (~1 min)
npm run data:events                  # rebuild the events history (~1 min)
npm run data:events:live             # read the live event sources (~3 min; the Action does this 4 times a day)
npm run data:markets                 # rebuild walking streets and weekly markets
npm run data:enrich                  # add Wikimedia photos + Wikipedia summaries (slow, resumable)
npm run data:enrich -- --sample 20   # dry run on 20 random places, writes nothing
npm run data:enrich -- --by-name     # also search photos by name for places that have none
node --import tsx scripts/clean-images.ts   # drop photos shared by unrelated places
node --import tsx scripts/prune-images.ts   # drop photos whose file does not name the place (slow, ~10 min)
```

### Automatic check for new places

`.github/workflows/enrich-photos.yml` ("Check for new places") asks TAT's catalog every night
whether its place list changed. Normally it did not: the run ends in minutes and commits nothing.
When there are new places they are merged in (`npm run data:check`), and only those get photos and
summaries, between 00:00 and 12:00 Thailand time, over several nights if needed. Photos already
found are kept. If TAT does not answer, or sends a file that looks incomplete, nothing is changed.

Most Commons files have no position, so the nightly search by position misses them. To look for
those by name, start the workflow by hand with `by_name`. Set `sample` to 100 first: it prints what
it would find for 100 random places and saves nothing. Disable the job from the Actions tab.

## AI trip helper (optional)

Copy `.env.example` to `.env.local` and set `DEEPSEEK_API_KEY`; in production set it in Vercel.
Without a key the helper is simply hidden. Limits (`AI_DAILY_PER_USER`, presentation code
`AI_DEMO_CODE`, …), the safeguards and the cost per request are in [docs/AI_COST.md](docs/AI_COST.md).

```bash
npm run ai:check     # 8 real requests: prints tokens and baht per request
```

## Tests

```bash
npm run build       # production build first (e2e runs against it)
npm run test        # Vitest: normalizers, provider pipeline, store queries, dedupe, events, planner, budget, AI safeguards
npm run test:e2e    # Playwright: pages, filters, attribution, APIs (desktop + mobile)
npx tsc --noEmit    # strict typecheck
npm run lint        # ESLint
```

## Deploying to Vercel

Import the repository into Vercel — no environment variables are required (the AI helper needs one). The snapshot ships
with the deployment; runtime uses no writable filesystem, no background jobs, and no paid
services. Photos are loaded by visitors' browsers directly from Wikimedia (hotlinked), which can
be slow or throttled under heavy traffic; mirroring them into the app is a future improvement.
See [docs/deployment.md](docs/deployment.md) for the full guide and free-tier notes.

## Documentation

- [docs/AI_COST.md](docs/AI_COST.md) — AI helper: tokens, cost, safeguards, settings
- [docs/PRESENTATION_QA.md](docs/PRESENTATION_QA.md) — how this differs from Google, demo script (Thai)
- [DESIGN.md](DESIGN.md) — the "Sunny Trail" visual system (colors, type, shapes, scenery)
- [docs/PROJECT_RESTRUCTURE.md](docs/PROJECT_RESTRUCTURE.md) — audit + migration from the
  database-backed architecture (and [PROJECT_DIRECTION_AUDIT.md](docs/PROJECT_DIRECTION_AUDIT.md)
  for the original data-source verification evidence)
- [docs/architecture.md](docs/architecture.md) — provider layer, snapshot store, rendering
- [docs/data-sources.md](docs/data-sources.md) — sources, licensing, refresh process
- [docs/deployment.md](docs/deployment.md) — local setup + Vercel
- [docs/FUTURE_FEATURES.md](docs/FUTURE_FEATURES.md) — accounts, database, live prices (documented, not implemented)

## Known limitations

- Most places still have no photo (the open dataset has none; Wikimedia covers
  mainly notable places). A photo can still appear on two nearby places (within 3 km).
- The dataset is an open-data snapshot and can be out of date; newly opened venues (cafés, new
  attractions) are not included.
- Stay prices are reference ranges; there is no live availability or booking.
- Events announced only on Facebook are not found; no source lists every
  event in Thailand. Check the linked page before travelling.
- Market times are the usual ones on record, some several years old; a market may skip a week or
  have closed for good.
- Distances in a plan are straight-line; roads are longer.
- `/recommend` matches stated preferences against existing records; it does not generate text.

## Honesty policy

Fields the sources do not provide stay unknown — opening hours, admission, and coordinates are
never invented. Unknown slugs/pages render explicit empty states. Estimated or missing facts
are labeled as such on every page.
