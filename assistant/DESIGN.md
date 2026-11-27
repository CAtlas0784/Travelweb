---
name: SiamAtlas
description: แผนที่ทอง — Gold Manuscript Atlas: a Thailand discovery platform styled as a royal map folio (flat lacquer, functional gold, Thai-first type)
colors:
  lacquer-ground: "#171310"
  lacquer-surface: "#201a15"
  lacquer-surface-2: "#282017"
  lacquer-surface-3: "#322820"
  gold: "#c9a227"
  gold-strong: "#e0b754"
  gold-hairline: "rgba(201, 162, 39, 0.22)"
  gold-hairline-strong: "rgba(201, 162, 39, 0.4)"
  gold-wash: "rgba(201, 162, 39, 0.12)"
  crimson: "#8f2b22"
  crimson-soft: "rgba(143, 43, 34, 0.18)"
  cream: "#ede3cf"
  cream-muted: "#b3a385"
  cream-subtle: "#8d8069"
  danger: "#d0705e"
  success: "#7ca874"
  warning: "#d9b45c"
typography:
  display:
    fontFamily: "Bai Jamjuree, Sarabun, sans-serif"
    fontSize: "52px"
    fontWeight: 700
    lineHeight: 1.08
    letterSpacing: "0em"
  display-sub:
    fontFamily: "Bai Jamjuree, Sarabun, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Sarabun, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.7
  data:
    fontFamily: "Bai Jamjuree, Sarabun, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.2
    fontVariantNumeric: tabular-nums
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "12px"
spacing:
  section: "48px"
  plate: "20px"
  tight: "8px"
components:
  search-field:
    backgroundColor: "{colors.lacquer-surface}"
    textColor: "{colors.cream}"
    rounded: "{rounded.md}"
    height: "56px"
  search-submit:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.lacquer-ground}"
    rounded: "0 {rounded.md} {rounded.md} 0"
    height: "56px"
  data-seal:
    backgroundColor: "{colors.lacquer-surface}"
    textColor: "{colors.gold-strong}"
    rounded: "50%"
    height: "84px"
  map-plate:
    backgroundColor: "#0d0b09"
    textColor: "{colors.cream}"
    rounded: "{rounded.md}"
---

# SiamAtlas — Gold Manuscript Atlas

## Overview

The whole site is a royal map folio you can query: flat deep-lacquer grounds, gold used
strictly as function (routes, numerals, primary action, active states), and one living
light per page — the map. The category's photo-carousel destination grid is refused; the
dataset carries no photography, so real geography (a self-drawn Natural Earth outline and
markers at true coordinates) is the imagery. Thai-first, modern-official register — the
manuscript tradition survives in gold-on-dark cartography and provenance seals, not in
painted texture.

## Colors

- Grounds are warm lacquer, never pure black: `lacquer-ground` for the page field,
  `lacquer-surface(-2/-3)` for elevated plates. Tint every surface from the lacquer hue.
- Gold is a working color with three intensities: `gold` (hairlines, borders),
  `gold-strong` (numerals, active states, primary fills), `gold-wash` (hover fills).
  Gold must always label something real — never ornament floating on the ground.
- Crimson `crimson` is the map's fill tint and reserved accents; do not use it for text.
- Text is cream tinted from the world (`cream`, `cream-muted`, `cream-subtle`) — never
  neutral gray. Contrast floor: body ≥ 4.5:1 on lacquer grounds.
- Map plates sit on `#0d0b09`, the darkest surface, so the map reads as the light source.

## Typography

- Display voice: **Bai Jamjuree** (600/700) — modern squared Thai+Latin; headlines set
  42–52px, balanced wrapping, line-height 1.08.
- Body voice: **Sarabun** (400/500) — the Thai official-document register; 16px body,
  measure ~46–66ch, line-height 1.7.
- Numerals in data contexts (counts, coordinates) use **tabular-nums** and Bai Jamjuree.
- Scale contrast is the hierarchy tool: huge place names against small data labels, not
  boxed sections.

## Layout

- Max width 1280px (`max-w-7xl`), gutters 16/24px.
- More space above a heading than below it; section rhythm 48px on mobile, 48–64 desktop.
- First-viewport composition: content column left (min 420px), map plate right (~55%),
  collapsing to stacked on mobile with the map never below 420px tall.
- One vertical-Thai-title moment is permitted per page (homepage only).

## Elevation & Depth

- Depth = hairline gold rules and soft shadow with offset: `gold-frame` = 1px
  `gold-hairline` border + inset highlight + `0 18px 44px rgba(0,0,0,.42)`.
- Zero-offset colored halos are banned; glows exist only as the map plate's radial light
  and marker drop-shadows.
- The map plate's radial gold wash is the page's single light; secondary sections stay
  flat.

## Shapes

- Radii small: 4–12px; seals and map markers are the only circles.
- Rules are full borders (hairline gold), never one-sided bars or stripes.
- Markers: gold circles with a lacquer-ground ring, drop-shadow glow, staggered drop-in
  (max ~60ms stagger, exponential ease-out).

## Components

- **Search field + submit**: joined control, hairline-strong border, gold fill submit;
  56px tall; works without JS (GET form to /explore).
- **Data seal**: 84px circle, `gold-strong` two-line label, used in rows of ≤3 for
  provenance principles.
- **Place card**: gold-frame; media slot is a gold mini-locator (Thailand outline, gold
  dot at the record's coordinates) — cards without coordinates show an explicit
  "no coordinates from source" state instead of invented imagery.
- **Region index**: a table plate (region, provinces, places, top provinces) with gold
  tabular numerals — not a card grid.
- **Map plate**: dark cartographic surface (`#0d0b09`), gold outline path, markers, and
  a counts annotation plate top-left; attribution line bottom-left.

## Do's and Don'ts

- **Do** keep gold functional: if a gold element does not label data or an action, delete it.
- **Do** show missing data honestly ("ไม่รู้ = ไม่เดา"); unknown fields render as explicit
  unknown states.
- **Do** theme browser chrome (selection, scrollbar, caret, focus rings) from gold.
- **Don't** add photography, stock imagery, or fabricated coordinates — the imagery is real
  geography only.
- **Don't** use glass/blur decoration, gradient text, kickers/eyebrows above headings,
  section numbers, or one-sided accent bars — all refused in this world's build.
- **Don't** introduce a second accent color; crimson is map-tint and reserved accents only.
- **Don't** let any page carry more than one vertical-title or radial-light moment.
