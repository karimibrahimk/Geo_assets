---
name: geo-ui-house-style
description: The team's visual house style for map-centred GIS web apps (Arabic RTL first, light and dark) — canvas map page with floating panels, free-area map padding, KPI tiles, foldable panels, filter accordion with pills, selected-item card, basemap gallery, layers button, tokens, type, radius and shadows. Use when designing or restyling screens of a map product. Presentation only: never adds data or functions.
---

# GIS house style (map-centred apps)

Distilled from the team's earlier GIS products (garden dashboard, facilities platform, mosques platform) and their
written screen spec. Written in our own words; the original spec stays private.

## Rule zero — style never changes the business
- This skill decides **how** approved things look and sit, never **what** exists.
- A pattern that needs data, indicators or functions the approved spec does not have is **left out**, or raised as a
  change request to the Business Owner. Example: a chart in an "analytics" panel that shows a measure nobody approved.
- When a style rule conflicts with an approved acceptance criterion, **the criterion wins**; record the deviation
  (screen spec "deviations" table). Example: the style allows two actions on the selected-item card, but an approved
  criterion requires Details, Edit and Delete there → three actions.
- An idea the style suggests but the spec lacks is a **proposal**: show it only in a separate, clearly marked
  prototype view (off by default), never in the approved default.
- Licences win over style: keep the map credit visible when the provider requires it.

## 1. Canvas map page
- The main map screen is a **canvas page**: it fills the viewport, no page header, footer or breadcrumbs.
- The app menu is a **drawer** that slides over the page (264 px, transform 200 ms `cubic-bezier(.2,0,0,1)`, dimmed
  scrim; closes on scrim, X and Esc; opened from a 28 px menu button in the title card). It overlays instead of pushing
  so the WebGL map is never resized while it moves. Other pages may keep a normal top bar.
- **Stage:** the map is absolutely positioned under everything. An overlay layer holds the panels; the overlay ignores
  pointer events and each panel re-enables them, so the map stays draggable between panels.
- Page entry: opacity fade 180 ms. Respect `prefers-reduced-motion` everywhere.

## 2. Free area
- Measure what each floating group covers (top row, start column, end column, bottom row) with a `ResizeObserver`,
  add a 12 px gap, and give the result to the map as padding (`map.setPadding`). Fit-to-bounds and centring then use
  the visible free area, not the area under the panels.
- Expose the same numbers as CSS variables `--map-inset-top/right/bottom/left`; map controls position themselves with
  them. Folding a panel changes the insets and the map re-pads.
- Below 1024 px all insets are 0 (panels are below the map).

## 3. Floating components
All floating parts are glass panels: surface at ~95 % opacity, backdrop blur, 1 px border, overlay shadow, 16 px radius.

| Component | Shape |
|---|---|
| **Title card** | Start of the top row, ~220–320 px wide. Line 1: 28 px menu button + page title (15 px bold). Line 2: scope caption (11 px, secondary). |
| **KPI tile** | 32 px icon tile (10 px radius, tone at ~12–14 % behind a toned icon), then label 11 px · value 18 px bold tabular · hint 10 px. Clickable tiles get a primary border on hover / when active. Grid: 2 columns on phones, more from wide screens — **as many tiles as approved indicators, never padded**. |
| **Floating panel** | Header: 28 px icon tile + title 13 px + 28 px fold button (`aria-expanded`). Body scrolls inside, top border. Fold state remembered in `localStorage`; all start open. Title shows "(n)" for active filters. |
| **Filter accordion** | One row per filter: icon tile, filter name (12 px), current value (11 px; "All" in secondary, a set value in primary), rotating chevron. One row open at a time. Options as wrapped pills (11 px, full radius; active = primary border + soft fill + primary text). "Clear all filters" appears when any filter is active. Filters drive everything on the page (tiles, map, lists). Ranges (dates) may use two inputs inside the row. |
| **Selected-item card** | Shown only when something is selected; ~300 px, bottom of the stage, centred. Header: name 14 px semibold + id · context 12 px + 28 px close. Body: three small stats. Actions: primary filled + outlined (more only if an approved criterion requires them — rule zero). |

## 4. Map
- Engine: MapLibre GL (or the project's ADR choice). The map canvas stays LTR; panels on top follow the page direction.
- **Basemaps:** satellite by default; also streets, dark streets and "no basemap". Choose from a **gallery** popover
  (~286 px, 2-column thumbnails ~72 px). Remember the choice. If tiles fail, fall back to "no basemap" and offer retry.
- **Controls** in the free area's top corner: zoom group; under it a column of 29 px square buttons — **Layers**
  (popover ~230 px: one row per layer with icon, name, count, switch; Esc closes) and **Basemap**. Scale bar, metric,
  max 100 px. Credit compact (visible if the provider's licence requires it).
- **Opening view:** fit the data (or the country) inside the free area.
- **Points:** status shown by shape + colour + label (never colour alone); clusters as a ring split by status share
  with the count in the centre; the selected item outlined in the accent.
- Map paint colours are read from the CSS tokens so both themes repaint the map.

## 5. Look
- **Tokens** (`:root` light, `[data-theme="dark"]` dark): `--bg --surface --surface-2 --border --text --text-2 --primary
  --on-primary --primary-soft --accent --accent-soft --info --success --warning --danger` + a status ramp + scrim and two
  shadows. No hard-coded colours in components. Palette: one confident primary, a rare gold/amber accent, neutrals
  tinted toward the primary. Check contrast in both themes (text ≥ 4.5:1, borders / shapes ≥ 3:1).
- **Type:** Tajawal (fallback Segoe UI, system-ui), line height 1.6. Page title 15 px bold (canvas) · panel title 13 px ·
  card title 12 px · body / legends 11 px · hints 10 px · KPI value 18 px. Latin digits in Arabic, tabular numbers.
- **Radius:** 10 px fields / buttons / small cards · 16 px panels / tiles · 22 px dialogs.
- **Shadows:** card `0 1px 2px -1px` + `0 12px 28px -22px`; overlay `0 10px 30px -12px` + `0 2px 8px -2px`, tinted with
  the primary's dark ink in light mode, black with higher alpha in dark mode.
- Logical properties only (`start` / `end`); never left / right in layout CSS.

## 6. Responsive
- Below 1024 px: the map sits on top (~60 vh, min ~360 px); panels stack under it, full width, in the order
  top row → filters → selected item → others. No insets.
- Phones: KPI grid 2 columns; any floating legend or theme panel starts collapsed.

## 0. Inputs the project must give (nothing project-specific lives in this skill)
| Input | Taken from | Used in |
|---|---|---|
| Approved indicators (KPI tiles, max 6) | approved spec | §3 KPI row |
| Approved filters and their values | approved spec | §3 filter accordion |
| Actions allowed on a selected item, per role | approved spec | §3 selected-item card |
| Basemap providers and their licence terms | technical decision (ADR) | §4 gallery, credit |
| Brand colour, if the team overrides teal | product owner | §5 tokens |

## 7. Acceptance checklist
- [ ] At 1440 × 900 the opening view sits in the free area between panels, not under them.
- [ ] Folding a panel enlarges the free area, the map re-pads, and the fold survives a reload.
- [ ] Opening the drawer does not resize the map.
- [ ] Every filter updates tiles, map and lists together.
- [ ] Light and dark both work, including map colours; contrast measured.
- [ ] RTL: start column on the right, end column on the left, logical properties only.
- [ ] Mobile: no horizontal scroll; map first, panels below.
- [ ] Rule zero: nothing shown that the approved spec does not contain; deviations recorded.
- [ ] Proposals (ideas not in the spec) only in a separate marked view, off by default.

## 8. How to check that this skill helps
Measure every use; keep the numbers in the project's AI log.
- **Quality:** share of the §7 checklist met at first review (automate what can be: a browser script that opens the
  page and asserts each item); number of review rounds before the owner accepts the design; deviations recorded.
- **Time:** wall-clock and AI working time per design iteration, taken from the session transcript timestamps
  (not estimated).
- **Tokens:** output, new input and cache-read tokens per iteration, from the same transcript.
- **Controlled comparison (blind A/B):** two fresh agents get the same approved spec and the same screen brief;
  one has this skill, one does not. Compare checklist score, a blind reviewer's choice, time and tokens.
  Observational data from a single project is not proof — earlier iterations also taught the agent.
