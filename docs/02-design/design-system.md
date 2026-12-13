# GeoAssets — Design System

| | |
|---|---|
| Version | 0.4 (team house style, skill-based) |
| Date | 2026-12-13 |
| Covers | NFR-005 (simple UX), NFR-013 (accessibility basics), FR-032 (status not by color alone), FR-050 (AR/EN, RTL/LTR) |
| Source | Common factors of the team's earlier GIS products (iscope / garden dashboard, building_fix, mosque_manage) — §0 |

## 0. Where this comes from

v0.1 / v0.2 were invented from generic principles and were rejected as "far from our designs". v0.3 starts from
what the team's three recent GIS products share (read from their design docs and CSS, not copied):

| Common factor | Applied here |
|---|---|
| One token set with the same names, light + dark via `[data-theme="dark"]`, no hard-coded colours | §1 |
| Palette from the product identity: one confident primary, a rare gold accent, neutrals tinted toward the primary | §1 |
| Soft, wide, primary-tinted shadows, only on floating layers | §3 |
| Radius trio 10 / 16 / 22 | §3 |
| Arabic-first font (Tajawal), compact sizes, tabular numbers, organised high density | §2 |
| The map is the hero: vector + satellite basemaps, status-ring clusters, restyled controls, tiny attribution | §5 |
| Written screen patterns (spatial, executive, register) | §4 |
| Functional motion 120–250 ms, reduced-motion respected | §6 |
| A written direction with "yes / no" | below |

The house style is now captured as a reusable skill: `.claude/skills/geo-ui-house-style/` (canvas map page, free
area, floating components, map tools, look, responsive, acceptance checklist, and **rule zero: style never changes the
business**). This document holds the GeoAssets values; the skill holds the patterns.

**Direction — "calm operations map".** A modern municipal operations tool, not a portal.

| Yes | No |
|---|---|
| The map fills the screen; information floats on it | Classic page with a small map in a box |
| Organised density: compact type, KPI tiles, short labels | Big headings, wide empty margins, marketing copy |
| One teal primary, gold used rarely (focus of attention) | Purple gradients, neon, several competing accents |
| 1 px borders, soft tinted shadows on floating layers only | Heavy shadows, old Bootstrap look |
| Status shapes (● ◆ ■); status always also as text (category icon inside = CR-01, Future Enhancement) | Colour-only status |
| Functional motion (breathing pins at street zoom, fades) | Decorative motion everywhere |

## 1. Colour tokens

Contrast measured with the WCAG formula (session script). Text ≥ 4.5:1; field borders and status shapes ≥ 3:1.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#F2F6F6` | `#061517` | App background |
| `--surface` | `#FFFFFF` | `#0B2225` | Panels, cards, tables |
| `--surface-2` | `#E7F0F0` | `#11302F` | Table head, hover, inactive segments |
| `--border` | `#D2E2E2` | `#1E4245` | Dividers (decorative) |
| `--field-border` | `#7E9496` (3.2:1) | `#5F7F82` (3.8:1) | Input boundaries (NFR-013) |
| `--text` | `#0C2A2D` (15.2:1) | `#E4F2F1` (14.4:1) | Main text |
| `--text-2` | `#46625F` (6.6:1) | `#9AB8B5` (7.8:1) | Secondary text |
| `--primary` | `#0A6A6E` (6.4:1) | `#2CC4B0` (7.6:1) | Primary actions, active item |
| `--on-primary` | `#FFFFFF` | `#022B26` | Text on primary |
| `--primary-soft` | `#DCEFEE` | `#0F3A38` | Selected background |
| `--accent` / `--accent-soft` | `#8A5A00` / `#FFF1C9` | `#FEC10E` / `#3A2E08` | Rare emphasis (selected asset ring, "proposal" tags) |
| `--info` | `#005FA3` | `#7DB4F0` | Info |
| `--danger` / `--danger-soft` | `#C1372B` / `#FCE8E6` | `#F58A7F` / `#3A1715` | Errors, destructive actions |

### Asset status (team status colours; shape + colour + label — FR-032)
| Status | Arabic | Shape | Light | Dark |
|---|---|---|---|---|
| Good condition | بحالة جيدة | ● circle | `#2F8F4E` | `#6FD08C` |
| Needs maintenance | يحتاج إلى صيانة | ◆ diamond | `#A86A00` | `#F0B04A` |
| Out of service | خارج الخدمة | ■ square | `#C1372B` | `#F58A7F` |

Status colours are used for **shapes, rings and bars** (≥ 3:1 in both themes). The status **label is always written in
`--text`** — in light mode two status colours are below 4.5:1 as text (4.1 and 4.4), so they are never used for text.

## 2. Typography
- **Font:** Tajawal 400 / 500 / 700 / 800 (Arabic + Latin, SIL OFL), fallback `"Segoe UI", system-ui, sans-serif`.
- **Compact scale (px):** 10 hint · 11 legend / small labels · 12 table / panel body · 13 panel title · 14 body ·
  15 page title in canvas screens · 18 KPI value · 24–28 page title on normal pages.
- Line height 1.6 (Arabic). No letter-spacing on Arabic.
- **Numbers:** Western digits (DD-06), `font-variant-numeric: tabular-nums`, LTR-isolated.

## 3. Shape and depth
- Radius: `--radius-field` 10px (fields, buttons, small cards) · `--radius-card` 16px (panels, KPI tiles) ·
  `--radius-dialog` 22px.
- Shadows (only on floating layers):
  - `--shadow-card`: `0 1px 2px -1px rgb(4 40 42/.10), 0 12px 28px -22px rgb(4 40 42/.45)`
  - `--shadow-overlay`: `0 10px 30px -12px rgb(4 40 42/.35), 0 2px 8px -2px rgb(4 40 42/.18)`
  - dark: same geometry in black at higher opacity.
- Floating panels: `--surface` at 96 % with an 8 px backdrop blur, 1 px `--border`, `--shadow-overlay`.

## 4. Screen patterns
| Pattern | Screens | Composition |
|---|---|---|
| **Spatial** | SCR-03 Assets (map), SCR-06 location picker | Map fills the stage. Floating: top row = title card + KPI tiles (status tiles are filters); start = filters panel (foldable); centre-bottom = selected-asset card; end = map tools + legend. Below 1024 px the map is 58 vh and the panels stack under it. |
| **Executive** | SCR-07 Dashboard | KPI row, then charts with exact numbers |
| **Register** | SCR-04 list, SCR-08 categories, SCR-09 users | Filter bar, table (cards on phones), dialogs for edit |
| **Form** | SCR-01, SCR-06 | One column of labelled fields + map card |

## 5. Map
- Engine in the prototype: **MapLibre GL** (team standard). Final engine and providers = Phase 03 ADR (NFR-010).
- Basemaps: **satellite** (default, Esri World Imagery in the prototype — licence / cost to be decided in the ADR,
  DEC-19) and **streets** (OpenFreeMap vector: Liberty in light, Dark in dark). Switch in the map tools.
- Markers (approved): status shape filled with the status colour, no icon; 22 px, 32 px with a gold ring when selected.
  *Future enhancement CR-01 (DEC-44, not in scope):* category icon inside the shape, 30 / 40 px.
- Clusters: ring split by status share (good / maintenance / out), count in the centre (team pattern).
- Controls: grouped, 12 px radius, soft shadow; attribution 9 px.
- RTL: the map canvas stays LTR (coordinates never mirror); the panels on top are RTL.

## 6. Motion
- Page and panel entry: opacity / 6 px rise, 180–250 ms.
- Markers "breathe" at street zoom (≥ 15): scale 1 → 1.12 with a fading halo, 2.6 s, staggered; selected marker pulses.
- Everything stops under `prefers-reduced-motion`.

## 7. Accessibility basics (NFR-013) — checklist per screen
Keyboard path for every action (the list view is the keyboard alternative to the map) · visible 2 px focus ring in
`--primary` · contrast per §1 · visible label on every field · error text next to the field, first invalid field
focused · status = shape + label + colour · `lang` / `dir` follow the chosen language.

## 8. Copy (AR / EN)
Short, direct, says what to do next: «هذا الحقل مطلوب.» / "This field is required." ·
«يجب أن يكون الموقع داخل المملكة العربية السعودية.» / "The location must be inside Saudi Arabia."
