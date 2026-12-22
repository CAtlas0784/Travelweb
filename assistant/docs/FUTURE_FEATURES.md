# Future Features (documented, deliberately NOT implemented)

This version of the platform is database-free and auth-free by design. The items
below are recorded so they can be added later without redesigning the architecture. Each notes
the integration boundary that already exists.

## Storage & content management
- **Database-backed content** — the provider layer (`lib/data-sources/`) normalizes every
  source into `NormalizedPlace` records. A future storage provider would implement the same
  read contract as `lib/data-sources/store.ts` (search/filter/sort/paginate/get-by-slug),
  backed by Postgres/Supabase. The previous database-era schema (migrations, RLS, sync jobs)
  is preserved in git history (`be872a7`) as a reference design.
- **Admin dashboard** — place editing, import review, duplicate resolution. Requires storage
  plus an auth role; no UI shells are pre-created (rule: no decorative buttons).
- **Scheduled synchronization** — a Vercel Cron job (or GitHub Action) re-running
  `npm run data:refresh` on a schedule. Documented only: the free tier allows cron, but the
  current refresh cadence (TAT publishes yearly) does not need it.

## User features
- **Accounts** (registration, login, profiles) — Supabase Auth patterns from the previous
  iteration are preserved in git history; reintroduce behind the store boundary.
- **Favorites and collections** — the place detail page has a stable slug that can anchor
  user-saved lists once accounts exist.
- **Locale preference** — UI defaults to Thai-first with English fallbacks; a persisted
  per-visitor preference requires storage or cookies.

## Discovery
- **Map clustering + viewport queries** — current map renders up to 200 markers; cluster at
  scale and filter by map bounds.
- **Distance-based search** — coordinates exist on most records; add "near me" once a
  geolocation consent UX is designed.
- **Additional providers** — data.go.th provincial datasets, TAT Data API (`tatdataapi.io`,
  requires developer registration), OSM Overpass (ODbL attribution), Wikidata (CC0). Each
  plugs into the existing provider interface + Zod validation. See PROJECT_RESTRUCTURE.md §1.
- **Additional countries** — geo hierarchy already includes a `countries` concept in the
  dataset pipeline; province-scoped queries are the main thing to generalize.

## AI
- Shipped (December 2026): the trip helper on `/plan` — see `docs/AI_COST.md`.
- **Automatic event discovery** — today new events are added by hand to `events-curated.json`.
  A scheduled job could ask DeepSeek's web search for next month's events and open a pull
  request for a person to check. Needs the API key as a GitHub secret.

## Trip planning
- **Road distances and travel time** — plans use straight-line distance; a routing service
  (OSRM, Google Routes) would give real driving time.
- **Live room prices and booking** — needs a partner API (Agoda, Booking.com affiliate).
