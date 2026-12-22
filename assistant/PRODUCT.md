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

SiamAtlas turns "I have these days and this much money" into a finished Thailand trip: a day-by-day plan, a stay, events on those dates, and a total budget on one page. Success = a visitor leaves with a plan they can send to friends.

## Positioning

Google answers one question at a time and leaves the assembling to the traveller; SiamAtlas hands over the assembled trip, and shows where every fact came from. It does not compete on reviews, live prices or booking — it links to Google Maps and the property for those.

## Constraints

- Database-free and account-free by owner decision — a trip lives in its URL. AI (DeepSeek) is limited to rearranging a trip among real places; it never writes place facts and never does the budget arithmetic. The site must work fully without it.
- No image assets exist in the dataset (TAT export carries no photos): the visual world cannot rely on photography of the places themselves; maps, typography, and data-derived visuals carry it instead.
- Deploys on Vercel free tier; snapshot loaded in memory; content is Thai-first with English fallback fields.
- OpenStreetMap tiles available (attribution required); Leaflet already integrated.
- Dark navy + cyan tokens are the INCUMBENT look being replaced by this redesign; they are not commitments.
