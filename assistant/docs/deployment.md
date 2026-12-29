# Deployment — local setup, Vercel and GitHub Pages

## 1. Local development

Requirements: Node 24.x (matches the repo's engines), npm 11.

```bash
npm install
npm run dev            # http://localhost:3000
```

The committed dataset snapshot (`src/data/places.json.gz` + `src/data/geo.json`) is all the
runtime needs. **No environment variables are required** — there are no secrets in this
architecture.

To rebuild the snapshot from the live sources (optional; needs internet):

```bash
npm run data:refresh
```

## 2. Checks before deploying

```bash
npx tsc --noEmit      # strict typecheck
npm run lint          # ESLint
npm run build         # production build
npm run test          # Vitest unit tests (34)
npm run test:e2e      # Playwright e2e (32; builds must exist: npm run build first)
```

All of the above pass with zero credentials configured — verified 2026-11-27.

## 3. Deploying to Vercel (free tier)

1. Push the repository to GitHub.
2. In Vercel: **Add New → Project → Import** the repository.
3. Framework preset: **Next.js** (auto-detected). Build command and output are the defaults.
4. **Environment variables: none required.** Leave all fields empty.
5. Deploy.

Notes that keep the deployment inside Hobby-tier limits:

- **No database / no SQL / no secrets** — nothing to provision or rotate.
- **No writable filesystem at runtime**: the snapshot is read-only and traced into the
  function bundle via `outputFileTracingIncludes` (next.config.ts).
- **No background jobs**: dataset refresh is a manual commit (see below); Vercel Cron is not
  required at the current yearly source cadence.
- **Function behavior**: `/explore`, `/search`, `/places/[slug]`, `/provinces/[slug]` run as
  Node serverless functions; the gz snapshot decompresses once per cold start (~100–400 ms).
  Static pages (`/`, `/about`, `/categories`, `/regions`) serve from the CDN.
- **API caching**: public responses send `Cache-Control: public, s-maxage=…,
  stale-while-revalidate=…`, so most traffic is served from the edge cache.

### Refreshing data on the deployed site

```bash
npm run data:refresh          # locally
git commit src/data/*.json*   # commit the refreshed snapshot
git push                      # Vercel rebuilds and serves the new snapshot
```

This manual flow matches the yearly update cadence of the primary source. Automating it
(GitHub Action or Vercel Cron) is documented in docs/FUTURE_FEATURES.md.

## 4. GitHub Pages (static, no server)

`.github/workflows/deploy-pages.yml` builds a static version of the same site, tests it in a
real browser and publishes it at https://catlas0784.github.io/Travelweb/. It runs on every push
to `main` that touches `assistant/`, after each data job, and by hand from the Actions tab.

One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

To try it locally:

```bash
npm run build:pages    # writes out/
npm run start:pages    # http://localhost:4000/Travelweb/
npm run test:pages     # Playwright, against out/
```

How it differs from `npm run build`:

- Files named `*.static.ts(x)` are used instead of `*.server.ts(x)` (`pageExtensions` in
  next.config.ts). There are no `/api` routes.
- Pages that depend on the URL query (`/explore`, `/search`, `/recommend`, `/plan`, `/stays`,
  `/events`, `/events/markets`) share one `view.tsx` between both builds. On Pages it runs in the
  browser over `/data/places.json` and `/data/stays.json`.
- **The AI helper is off.** Its key must stay on a server; anything in a static build is public.
  Never add `DEEPSEEK_API_KEY` to this workflow.
- Plain `<form>`, `<a>` and `fetch()` need `sitePath()` (lib/site.ts) for the `/Travelweb` prefix;
  `<Link>` adds it by itself.

## 5. Honest limits (do not assume unlimited capacity)

- **Vercel Hobby**: fair-use bandwidth/function invocations apply; the map's OSM tile
  requests come from visitors' browsers directly to tile.openstreetmap.org and are subject
  to the OpenStreetMap tile usage policy (low-volume demo traffic is fine; heavy traffic
  should switch to a dedicated tile provider).
- **Dataset freshness**: content is as fresh as the last `data:refresh` (primary source
  publishes yearly). Each place page shows the source record's own last-updated date.
- **In-memory rate limiting** (`/api/*`) is per server instance; a multi-instance deployment
  would need a shared store (documented in architecture.md).
- **The snapshot file is committed to git** (~3.5 MB gz); history grows by that size per
  refresh. Acceptable for a portfolio repository; GitHub LFS is an option if refreshes become
  frequent.

## 6. Monitoring

- `GET /api/health` — deployment status: snapshot presence, place/province counts, build time.
- `GET /api/sources` — the source registry as JSON (same data as `/about`).
- Vercel dashboard logs capture server-side errors (route handlers log unexpected failures
  with a sanitized response — stack traces never reach clients).
