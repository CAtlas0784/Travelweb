---
name: SiamAtlas
description: Sunny Trail — a bright daytime travel look taken from the project presentation (sky gradient, coral pill headings, orange pill buttons, brown text, polaroid cards, grass hills); the map still shows only real data.
colors:
  sky-top: "#8fd6fb"
  sky-mid: "#c4eaff"
  sky-low: "#eaf7ff"
  horizon-cream: "#fff8ea"
  surface: "#ffffff"
  surface-2: "#fff7e8"
  surface-3: "#ffeccb"
  kraft-paper: "#f0dcb4"
  ink: "#5b2c25"
  ink-muted: "#7a4a40"
  ink-subtle: "#8a5f55"
  pill-coral: "#ee6a4b"
  accent: "#cf4424"
  accent-strong: "#a8341a"
  orange: "#ffa010"
  orange-strong: "#ffb43d"
  grass: "#6fcb4f"
  grass-deep: "#2e8040"
  jade: "#2a8f4e"
  sky-ink: "#1f78ad"
  hairline: "rgba(91, 44, 37, 0.16)"
  hairline-strong: "rgba(91, 44, 37, 0.34)"
typography:
  display:
    fontFamily: "Mali, Kanit, sans-serif"
    fontSize: "42px"
    fontWeight: 700
    lineHeight: 1.22
  heading:
    fontFamily: "Mali, Kanit, sans-serif"
    fontSize: "21px"
    fontWeight: 700
  body:
    fontFamily: "Kanit, sans-serif"
    fontSize: "15.5px"
    fontWeight: 400
    lineHeight: 1.7
  coordinates:
    fontFamily: "Consolas, monospace"
    fontSize: "11.5px"
rounded:
  card: "16px"
  panel: "24px"
  pill: "999px"
components:
  pill-heading:
    backgroundColor: "{colors.pill-coral}"
    textColor: "#ffffff"
    rounded: "{rounded.pill}"
  pill-button:
    backgroundColor: "{colors.orange}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  polaroid:
    backgroundColor: "{colors.surface}"
    padding: "10px 10px 0"
---

# SiamAtlas — Sunny Trail

Source of the look: the project presentation "การพัฒนาเว็บไซต์แนะนำสถานที่ท่องเที่ยวไทยด้วย AI"
(bright sky, coral label pills, orange pills, brown handwritten-style Thai lettering,
polaroid photos, kraft paper, grass hills). Mood and layout ideas only — all scenery is
self-drawn SVG (`src/components/scenery/scenery.tsx`); no artwork is copied from the deck.

**Icons:** Lucide SVGs, or one drawn on the same 24 px grid (`components/ui/topic-icon.tsx`). Never emoji in the interface.

## Colors

- Page = a fixed sky gradient (`sky-top` → `horizon-cream`). Cards are white or cream.
- **Coral** (`pill-coral`) = label pills and active nav, with white **large bold** text only
  (white on coral is ~3:1). For small coral text/fills use `accent` (≥ 4.5:1).
- **Orange** = primary action (pill buttons), with brown text. **Grass/jade** = land and
  positive values. Text is warm brown, never neutral gray or black.
- Footer is `grass-deep` with cream text (≥ 4.5:1).

## Typography

- Headings, pills, nav and buttons: **Mali** (rounded hand-lettered Thai), 600–700.
- Reading text: **Kanit** 400 (300 is too thin on a light page). Coordinates stay monospace.

## Shapes & depth

- Everything is round: pills 999px, panels 24px, cards 16px. Shadows are soft and warm
  (`rgba(80,50,30,.14)`); pills get a 3px "pressed" bottom edge.
- Place cards are **polaroids**: white border, thick bottom, slight deterministic tilt
  (`polaroidTilt` in `place-card.tsx`). The picture is the record's real photo when it has
  one (with credit), otherwise the real-coordinates locator on the Thailand outline.
- Sources sit on a **kraft-paper** card (`.kraft`).

## Logo

A coral map pin with a sun at its centre, on a sky tile with green hills
(`src/app/icon.svg` = favicon, `src/app/apple-icon.png`, and the `LogoMark`
component in `src/components/brand/logo-mark.tsx` shown beside the wordmark).

## Scenery

`Sun`, `Cloud` (drifting), `Tree`, `Hills`, `SkyDecor` — decorative, `aria-hidden`,
pointer-events none. Hills rise out of the footer. Keep scenery to the page edges; never
behind body text.

## Map

Daylight: sky-blue sea with white wave lines, grass-green land with a cream outline, coral
and orange markers with white rings, brown labels with a white halo. OSM and satellite tiles
are shown as-is (no night filter). Graticule values, markers and labels still derive from the
dataset and its projection.

## Do's and Don'ts

- **Do** keep unknown data as explicit unknown states and every map element real.
- **Do** keep small text brown-on-light; use white text only on large bold coral pills.
- **Don't** use gradient text, glass panels, or dark surfaces (the old "Chart of Siam" dark
  theme is retired).
- **Don't** import raster characters/trees/fences from the presentation — they are
  third-party assets.
