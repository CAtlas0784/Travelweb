---
name: SiamAtlas
description: Chart of Siam — the site IS a nautical-style working chart of Thailand (ocean-indigo chart field, jade landmass, mango markers, Kanit type)
colors:
  chart-ground: "#0b1526"
  chart-field: "#0d1830"
  chart-surface: "#101f3d"
  chart-surface-2: "#15264a"
  chart-surface-3: "#1b2f55"
  mango: "#ffa033"
  mango-strong: "#ffb35c"
  mango-soft: "rgba(255, 160, 51, 0.14)"
  jade: "#2ec4a0"
  jade-soft: "rgba(46, 196, 160, 0.14)"
  sky: "#7fd1e8"
  sky-soft: "rgba(127, 209, 232, 0.14)"
  coral: "#e8734d"
  ink: "#f2f5fb"
  ink-muted: "#a9bdd9"
  ink-subtle: "#5e7ba6"
  hairline: "rgba(127, 209, 232, 0.22)"
  hairline-strong: "rgba(127, 209, 232, 0.42)"
typography:
  display:
    fontFamily: "Kanit, sans-serif"
    fontSize: "44px"
    fontWeight: 700
    lineHeight: 1.16
    letterSpacing: "-0.01em"
  heading:
    fontFamily: "Kanit, sans-serif"
    fontSize: "21px"
    fontWeight: 600
  body:
    fontFamily: "Kanit, sans-serif"
    fontSize: "15.5px"
    fontWeight: 300
    lineHeight: 1.7
  data:
    fontFamily: "Kanit, sans-serif"
    fontSize: "14px"
    fontWeight: 700
    fontVariantNumeric: tabular-nums
  coordinates:
    fontFamily: "Consolas, monospace"
    fontSize: "11.5px"
    fontWeight: 400
rounded:
  xs: "4px"
  sm: "6px"
  md: "10px"
  lg: "16px"
spacing:
  section: "48px"
  panel: "48px"
components:
  search-field:
    backgroundColor: "#f2f5fb"
    textColor: "#16264f"
    rounded: "{rounded.md}"
    height: "48px"
  search-submit:
    backgroundColor: "{colors.mango}"
    textColor: "#16264f"
    rounded: "0 {rounded.md} {rounded.md} 0"
    height: "48px"
  docked-panel:
    backgroundColor: "{colors.chart-surface}"
    textColor: "{colors.ink}"
    width: "520px"
    borderTop: "3px solid {colors.mango}"
  chart-plate:
    backgroundColor: "#0d1830"
    textColor: "{colors.ink}"
---

# SiamAtlas — Chart of Siam

## Overview

The site IS a working nautical-style chart of Thailand. The first viewport is the chart
itself: ocean-indigo field with a subtle wave texture, degree graticule with REAL tick
labels (8°N–20°N, 98°E–106°E), the landmass drawn from Natural Earth 50m data (public
domain) in saturated jade with a mango stroke, and one mango marker per verified place at
its true coordinates. A docked control panel owns the left edge; a ruled data footline
spans the bottom. The composition is asymmetric and chart-driven — it refuses the
centered-hero-plus-card-grid template that reads as machine-made.

## Colors

- Chart fields: `chart-ground` (page), `chart-field` (map), `chart-surface(-2/-3)`
  (docked panels and plates) — all deep ocean indigo, tinted from the same hue.
- Accents have three fixed roles: **mango** = primary action + landmass stroke + counts;
  **jade** = landmass fill + data/positive values; **sky** = secondary data + graticule
  labels. No other accent may join.
- Text is blue-tinted ink (`ink`, `ink-muted`, `ink-subtle`) — never neutral gray.
- Hairlines are sky-alpha (`hairline`, `hairline-strong`) and carry the chart's ruling.
- Map pages may darken standard OSM tiles via CSS filter (`.map-night`) to sit in the
  world; OSM attribution is always rendered.

## Typography

- Single family: **Kanit** (owner-selected), weights 300–800.
- Display: 44px/700, line-height 1.16, key words colored (jade/mango) — never gradient text.
- Body: 15.5px/300, line-height 1.7.
- Data (counts, ranks, coordinates): Kanit 600–700 with `tabular-nums`; coordinate
  readouts use Consolas monospace (real values only).

## Layout

- The chart is full-viewport on desktop (`100vh - topbar`), docked control panel fixed at
  520px on the left; below 1024px the panel stacks above a chart of ≥540px height.
- Graticule + tick labels sit inside the chart space; panel overlaps only the left 520px.
- Atlas-index rows use dotted leaders (name ····· count · region) — a table reflex, not cards.
- Section rhythm 48px; more space above headings than below.

## Elevation & Depth

- Elevation = ruled lines + one soft offset shadow per plate (`chart-frame`: sky hairline
  + inset highlight + `0 18px 44px rgba(0,0,0,.42)`).
- Sea texture is a repeating wave-line SVG pattern at 7% opacity — material, not
  decoration; never use glass/blur panels over the chart.
- Markers carry a 6px drop-shadow glow (functional: visibility on jade land).

## Shapes

- Radii: 4–16px; panels and cards moderate, chart edges square.
- Markers: mango circles with dark ring; every 6th sky (density rhythm); labeled markers
  9px vs standard 6px. Labels clip-safe: skipped when they would leave the chart field.
- Compass rose and scale bar (labeled "ประมาณ") are chart furniture, top-right/bottom-right.

## Components

- **Docked panel**: brand row is the site topbar (brand, nav, coordinates readout
  `100°31′E 15°15′N · WGS84 · TH`); panel = display headline, offer, search, atlas-index.
- **Search + submit**: joined, light field on dark chart, mango submit; works without JS.
- **Atlas-index rows**: `01 จังหวัด ····· count region` with mango number, jade count.
- **Place card**: chart-frame; media slot = jade mini-map of Thailand with mango dot at
  the record's true coordinates; explicit "ไม่มีพิกัดจากแหล่งข้อมูล" state when absent.
- **Data footline**: full-width ruled strip `8,634 | 77 | 56 | 2` with mango numerals and
  attribution — replaces the stat-card row.

## Do's and Don'ts

- **Do** keep every map element real: graticule values, markers, and labels derive from
  the committed dataset and its projection.
- **Do** show unknown data as explicit unknown states.
- **Do** theme browser chrome (selection, caret, scrollbars, focus) from mango/sky.
- **Don't** add photography or stock imagery — geography is the imagery.
- **Don't** use gradient text, kickers/eyebrows, section numbers, glass panels, hard
  offset shadows, or one-sided accent bars — refused by the floor and this build.
- **Don't** center the hero or reintroduce uniform card grids: composition stays
  chart-driven and asymmetric.
- **Don't** switch the typeface: Kanit is the owner's explicit choice.
