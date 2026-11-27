# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: Next.js 16 App Router + TypeScript + Tailwind v4 + shadcn-style components — the incumbent codebase answers the stack question; no greenfield decision to record.

## Users

Primary: Thai-speaking travelers and locals planning trips anywhere in Thailand — browsing for ideas (weekend trip, new province) or checking a specific place's facts (hours, fees, location). They browse in Thai first, English second.
Secondary: anyone verifying that a place on the internet is real — the attribution pages let them follow the data back to its source.
Inferred from repository evidence (docs/, README), not a live interview; treated as confirmed by the project owner's ongoing direction.

## Product Purpose

SiamAtlas is a nationwide Thailand discovery website: search, filter, and read about 8,634 real places across all 77 provinces. It exists to prove that a discovery site can run entirely on verified open data — every record carries its source, license, and last-updated date; missing facts stay unknown. Success = a visitor finds a place they want to visit and trusts what they read.

## Positioning

The mechanism a competitor cannot copy without changing its data practices: zero-database, zero-trust-content architecture — a committed open-data snapshot with per-record provenance rendered as part of the interface, and an honesty policy (unknown ≠ invented) visible on every page. Government-grade provenance presented as a consumer product.

## Constraints

- Database-free, account-free, AI-free by owner decision (documented in docs/FUTURE_FEATURES.md) — no login, no personalized state, no generated content.
- No image assets exist in the dataset (TAT export carries no photos): the visual world cannot rely on photography of the places themselves; maps, typography, and data-derived visuals carry it instead.
- Deploys on Vercel free tier; snapshot loaded in memory; content is Thai-first with English fallback fields.
- OpenStreetMap tiles available (attribution required); Leaflet already integrated.
- Dark navy + cyan tokens are the INCUMBENT look being replaced by this redesign; they are not commitments.
