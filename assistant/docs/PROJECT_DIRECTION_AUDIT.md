# Project Direction Audit — AI Smart Assistant → Thailand Discovery Platform

**Date:** 2026-11-27
**Scope:** `assistant/` Next.js application (56 TypeScript source files + 3 SQL migrations)
**Trigger:** Product direction change — the AI Smart Assistant is discontinued. The codebase becomes a nationwide, data-driven discovery platform for places across Thailand. No AI features in the current release.

---

## 1. Baseline Verification (executed 2026-11-27)

| Check | Result |
|---|---|
| `npx tsc --noEmit` | **FAIL** initially (5 errors) → **PASS** after mechanical fixes (see §5.1) |
| `npm run lint` | Initial: 16 problems → after fixes: **8 errors / 6 warnings, all inside AI-specific files** (removal candidates) |
| `npm run build` | **FAIL** initially (3 distinct causes) → **PASS** after fixes: 16 routes, PPR enabled |
| Tests | **No tests exist yet.** Vitest and Playwright are installed but unconfigured. |

Build failures found and fixed during the baseline (all mechanical, all in reusable code):

1. `Label` imported from `@/components/ui/input` but exported from `@/components/ui/label` (login + register pages).
2. Next 16 `cacheComponents: true` (default config) rejects `export const runtime = 'nodejs'` / `maxDuration` / `dynamic = 'force-dynamic'` route-segment config — removed from all 9 route handlers.
3. `useSearchParams()` in the login page requires a `<Suspense>` boundary under `cacheComponents` — login page restructured.

Remaining lint errors (8) map to files scheduled for removal or rewrite:

| File | Error | Disposition |
|---|---|---|
| `components/chat/chat-workspace.tsx` | refs-during-render ×2, setState-in-effect ×2 | **Remove** (chat UI) |
| `components/layout/app-shell.tsx` | setState-in-effect (drawer close) ×1, unused `DailyUsageBadge` ×1 | **Fix** during rewrite (shell is reused) |
| `lib/ai/budget.ts` | `no-explicit-any` | **Remove** |
| `lib/db/conversations.ts` | `no-explicit-any` | **Remove** |
| `lib/db/usage.ts` | `no-explicit-any` | **Remove** |

---

## 2. What Has Already Been Built

The application was scaffolded today (Next 16.4.6, React 19.3, Tailwind v4, TypeScript strict) and implements a complete but now-obsolete AI chat product. Inventory by area:

### Authentication & session infrastructure (REUSE — high value)
- `middleware.ts` — @supabase/ssr session refresh, page guards (`/chat /history /usage /settings`), login-state redirects. **Reusable with new route list.**
- `lib/supabase/server.ts` — user-scoped cookie client + service client (health only). **Reuse as-is.**
- `lib/supabase/client.ts` — browser client singleton with configured-check. **Reuse as-is.**
- `lib/auth/session.ts` — `requireUser()` route guard (validates JWT via `getUser()`). **Reuse as-is.**
- `lib/errors.ts` — `AppError` taxonomy + `errorResponse()` mapper. **Reuse with adjusted codes.**
- `lib/validation/schemas.ts` — Zod schemas + `parseJsonBody()`. **Pattern reused; schemas replaced.**
- `app/(auth)/login`, `register`, `auth/callback` — complete email/password auth UI incl. email-confirmation states. **Reuse as-is.**
- `providers/auth-provider.tsx` — client session context. **Reuse as-is.**

### UI & design system (REUSE — high value)
- `globals.css` — dark-navy/cyan design tokens, markdown styles, focus/scrollbar/a11y treatments. **Reuse as-is.**
- `components/ui/*` — button, input/textarea, label, primitives (card/badge/skeleton/separator), dropdown-menu, dialog — shadcn-style, typed. **Reuse as-is.**
- `components/layout/app-shell.tsx` — responsive sidebar shell + user menu. **Reuse after rewrite of nav items + conversation list.**
- `lib/utils.ts` — cn(), formatters. **Reuse; add geo/number helpers.**
- `lib/api-client.ts` — typed fetch client with `ApiError`. **Pattern reused; endpoints replaced.**
- Fonts/layout/metadata — Geist Sans/Mono, SEO metadata. **Reuse.**

### Database (Supabase) (PARTIAL REUSE)
- `supabase/migrations/0001_schema.sql` — profiles (with `ai_provider_preference` column to drop), conversations, messages. **profiles kept; rest replaced.**
- `0002_rls.sql` — RLS enablement pattern, profile-creation trigger, grants. **Pattern reused; policies rewritten.**
- `0003_usage_functions.sql` — atomic quota RPCs (row-locked reservation/reconciliation). **Remove** (AI-specific), but the row-lock + SECURITY DEFINER + auth.uid() guard pattern is proven and will inform any future privileged writes.

### AI-specific code (REMOVE — full inventory)
| Path | Purpose |
|---|---|
| `config/pricing.ts` | verified provider pricing tables |
| `config/system-prompt.ts` | chat system prompt |
| `config/env.ts` | **keep file**; strip AI/provider sections, keep Supabase + limits |
| `lib/ai/*` (registry, router, errors, openai-compat, budget) | provider router, fallback, budget guard |
| `lib/ai/providers/{deepseek,groq,gemini}.ts` | provider adapters |
| `lib/chat/chat-service.ts` | chat orchestration |
| `lib/db/conversations.ts`, `lib/db/usage.ts` | chat/usage data access |
| `app/api/chat`, `api/conversations*`, `api/usage*` | AI endpoints |
| `app/(dashboard)/chat*`, `history` | chat UI |
| `components/chat/*` | workspace, composer, messages, markdown |
| `types/ai.ts`, AI rows in `types/database.ts` | types |
| `.env.example` AI keys | config |

**Evidence preserved in git history** — nothing valuable is lost by deletion; commit `ba51f6e`..(pre-migration) contains the working chat product.

### Overlap with the existing travel app (`apps/api`, `apps/web`)
The repository root already contains the Uthai Thani travel assistant (Express+Vite). The new platform supersedes its *concept* but not its code (different stack). The travel app remains untouched in `apps/` — the new platform lives in `assistant/` (folder name kept to avoid tooling churn; product identity comes from branding, not folder name).

---

## 3. Reuse Decision Summary

| Category | Verdict |
|---|---|
| Supabase clients, middleware, requireUser, AppError, auth pages | **Keep unchanged** |
| UI primitives, design tokens, utils, api-client pattern | **Keep unchanged** |
| App shell | **Keep, rewrite nav + recent list** |
| Profiles table + RLS pattern + profile trigger | **Keep** |
| Conversations/messages tables, chat UI, AI lib, AI endpoints, AI env keys | **Remove** |
| Rate limiter (`lib/security/rate-limit.ts`) | **Keep** — reused for data-source sync throttling |
| Generation lock | **Remove** |

---

## 4. Target Product (from direction change)

Nationwide Thailand discovery platform: places/attractions/food/stays/events/guides, multi-source ingestion with provenance, dynamic DB-backed content, admin-managed content, no AI. Full requirements live in the direction-change brief; the audit's job is the migration path.

## 5. Database Changes Required

New migration set (replacing conversations/messages/ai tables):

- **Keep:** `profiles` (drop `ai_provider_preference`).
- **Geo hierarchy:** `regions`, `provinces`, `districts`, `subdistricts` (normalized codes, FK chain, slugs, lat/lng centroids) — country column on the hierarchy root for future non-Thailand expansion.
- **Content:** `categories`, `places` (slug, name/name_en, description, lat/lng, address, province/district FKs, website/phone/hours JSONB, price level, status, soft delete), `place_media`, `place_categories` (M2M), `place_source_records` (provenance: source id, external id, original URL, retrieved_at, verified_at, license, raw payload JSONB), `data_sources` (registry), `events`, `articles`, `favorites`, `collections` + `collection_places`, `user_preferences`, `sync_jobs`, `sync_logs`.
- **RLS:** public read on published geo/content; owner-only on favorites/collections/preferences; admin-role writes on managed content; sync tables admin-only.
- **Indexes:** slugs (unique), FK indexes, `places` name trigram or ILIKE index, lat/lng btree (PostGIS-ready; enable PostGIS if available on the Supabase project, else fall back to bbox math documented in docs).

## 6. Data Sources — Investigated 2026-11-27 (with evidence)

| # | Source | Access verified today | License | Notes |
|---|---|---|---|---|
| 1 | **TAT Open Data Catalog** — `datacatalog.tat.or.th` CKAN; `tourist-attraction` dataset (32 MB JSON / 20 MB CSV, bilingual, geocoded) | ✅ CKAN API answered; direct resource URLs live | "Open Data Common" (Open Data Commons), TAT org, yearly updates, last updated 2026-06-12 | **Primary provider.** Bulk-download adapter + CKAN package API. |
| 2 | **data.go.th** (DGA national portal, CKAN) — 651 tourism datasets (provincial offices, "Open Data Common") | ✅ `package_search` answered | Open Data Common (per-dataset license check required) | **Secondary provider.** Heterogeneous per-province schemas → normalization-heavy; use for enrichment/gap-filling. |
| 3 | **TAT Data API** — `tatdataapi.io` (successor of C-Api), registration at `tourismthailand.org/developer` | Not yet (requires developer registration) | Free tier after registration | Documented; adapter interface ready; register key before live sync. |
| 4 | **OpenStreetMap / Overpass API** | Well-known public endpoint (verify EULA/rate limits at integration) | ODbL, attribution required | Good for POI coordinates nationwide; attribution mandatory. |
| 5 | **Wikidata SPARQL** | Public endpoint | CC0 | Restrictions-free enrichment (coordinates, images, IDs). |
| 6 | **Admin hierarchy seed** — GitHub datasets (Cerberus/Thailand-Address, codenuke SQL: 77 provinces / 928 districts / 7,364 subdistricts, GeoThai boundaries) | Verify license file before shipping | Mostly MIT — confirm | Used to seed `provinces/districts/subdistricts`. |

**Terms compliance:** no scraping of non-open sites; per-source license + attribution recorded in `data_sources` and rendered on place pages; no fabricated fields — unknown data stays null.

## 7. Recommended Migration Plan (safe, incremental)

1. **Fix baseline (done during audit):** Label imports, route-segment config, Suspense boundary → build green.
2. **Remove AI surface:** delete `lib/ai`, `lib/chat`, chat/history UI, AI endpoints, AI schemas; strip AI sections from `config/env.ts`, `types/database.ts`, `.env.example`; replace migrations 0001–0003 with platform schema (fresh, no deployments exist — clean replacement is safe; keep 0001 profiles/profile-trigger).
3. **Rebuild shell:** app-shell nav (Home/Explore/Regions/Events/Guides/Admin), landing → discovery homepage.
4. **Phase 2 schema → Phase 3 sources → Phase 4 dynamic core → Phase 5 frontend → Phase 6 admin → Phase 7 tests → Phase 8 docs** (per direction brief).
5. Each step keeps `tsc + lint + build` green; commits are modular.

## 8. Potential Breaking Changes

- Route map changes: `/chat`, `/history`, `/api/chat`, `/api/conversations*`, `/api/usage*` disappear; `/explore`, `/places/[slug]`, `/regions`, `/events`, `/guides`, `/admin` appear. Any saved URLs break (acceptable pre-release).
- `profiles.ai_provider_preference` column dropped — settings UI rewritten for discovery preferences.
- Auth flow, session cookies, and RLS model unchanged — no auth breaking changes.
- `.env.example` loses AI keys, gains none (sources 1–2 need no keys; TAT Data API key documented as optional future).

## 9. Risks / Open Items

- TAT JSON schema is undocumented (32 MB, no column spec) — first sync run must profile fields before writing the normalizer; unmapped fields land in raw payload JSONB, never silently dropped.
- data.go.th per-province schemas vary — enrichment-first strategy avoids a brittle generic parser.
- PostGIS availability on the target Supabase project is unconfirmed — schema ships PostGIS-ready but functional without it (bbox fallback), decision documented.
- Admin role assignment needs a Supabase-side decision (app_metadata role vs. a table) — resolved in Phase 2 and documented.
