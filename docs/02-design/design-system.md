# GeoAssets — Design System

| | |
|---|---|
| Version | 0.2 (light + dark, icons, motion) |
| Date | 2026-12-13 |
| Covers | NFR-005 (simple UX), NFR-013 (accessibility basics), FR-032 (status not by color alone), FR-050 (AR/EN, RTL/LTR) |

## 0. Visual direction (v0.2)
Three directions were built with the `variant` skill on the Assets map screen (Bulletin — quiet, Datasheet — framed,
Control room — dark). The team asked for **both light and dark**, category icons on the map and motion. Result: the
quiet direction for **light**, the control-room direction for **dark**, one deep-teal brand accent, Readex Pro for
titles and numbers, IBM Plex Sans Arabic for text, Bootstrap Icons (MIT licence) everywhere.

## 1. Colors

Contrast measured with the WCAG formula (script in the session log); text pairs must be ≥ 4.5:1, UI boundaries ≥ 3:1.

| Token | Value | Use | Contrast |
|---|---|---|---|
| `--c-primary` | `#0F6E5C` | Buttons, links, active nav, focus ring | 6.2:1 on white; white text on it 6.2:1 |
| `--c-text` | `#1D2330` | Body text | 15.7:1 |
| `--c-muted` | `#5B6475` | Secondary text, hints, counters | 6.0:1 |
| `--c-border` | `#8A93A3` | Input borders (on white surfaces) | 3.1:1 |
| `--c-line` | `#E2E5EB` | Dividers only (decorative) | — |
| `--c-bg` | `#F5F6F8` | Page background | — |
| `--c-surface` | `#FFFFFF` | Cards, panels, dialogs | — |
| `--c-danger` | `#B42318` | Error text, destructive buttons | 6.6:1 |

### Dark theme (measured on surface `#161B20`)
| Token | Value | Contrast |
|---|---|---|
| `--c-bg` / `--c-surface` | `#0D1114` / `#161B20` | — |
| `--c-text` | `#E9EDF1` | 14.7:1 |
| `--c-muted` | `#9AA4AE` | 6.9:1 |
| `--c-primary` | `#3CC2B4` (text on it `#061A18`, 8.2:1) | 7.9:1 |
| `--c-border` | `#6B7580` | 3.7:1 |
| status good / maintenance / out | `#3FB96B` / `#F0A030` / `#FF6B61` | 6.9 / 8.1 / 6.2:1 |
Light-theme values above were re-measured for v0.2: text `#121821` 17.8:1, muted `#5A6472` 6.0:1, primary `#0B5D63` 7.6:1.

### Asset status (FR-032, DD-05) — shape + color + label, never color alone
| Status | Arabic | Symbol | Color | Contrast (white symbol border / label text) |
|---|---|---|---|---|
| Good condition | بحالة جيدة | ● circle | `#1E7F45` | 5.0:1 |
| Needs maintenance | يحتاج إلى صيانة | ◆ diamond | `#B45309` | 5.0:1 |
| Out of service | خارج الخدمة | ■ square | `#B42318` | 6.6:1 |

Map markers (v0.2): the status shape filled with the status color, the **category icon** inside (Bootstrap Icons — DD-08,
CR-01), 2 px outline in the surface color, 30 px (40 px when selected). Clusters: a ring split by status share with
the count in the centre. **Motion:** at street zoom (≥ 15) markers breathe (scale 1 → 1.12, 2.6 s, staggered) with a
fading halo; the selected marker pulses; all motion stops under `prefers-reduced-motion`. The legend, list, details and dashboard always show the
**label** next to the symbol.

## 2. Typography
- **Fonts:** IBM Plex Sans Arabic for text, Readex Pro for titles and numbers (both SIL OFL, Arabic + Latin),
  fallback `Segoe UI`, `Tahoma`, `sans-serif`. Icons: Bootstrap Icons 1.11 (MIT). Final hosting = Phase 03 decision.
- **Scale (px):** 12 caption · 14 small / table · 16 body · 18 lead · 22 section title · 28 page title · 40 KPI.
- **Line height:** 1.7 for Arabic body, 1.5 for Latin; headings 1.3.
- **Numbers:** Western digits (0–9) in both languages for asset numbers, counts and dates (DD/MM/YYYY).
  *Design choice, keeps numbers identical in AR and EN and in search; easy to switch if the BO prefers
  Arabic-Indic digits.*

## 3. Layout and spacing
- 4 px base; spacing steps 4 · 8 · 12 · 16 · 24 · 32.
- Breakpoints: **mobile** < 768 px (single column, bottom bar, bottom sheets) · **desktop** ≥ 768 px (top bar,
  side panel 360 px next to the map).
- Radius: 8 px controls, 12 px cards / dialogs. Shadow only on floating elements (panels, dialogs, toasts).
- **RTL / LTR:** layout uses logical properties (start / end), so it mirrors automatically; icons with direction
  (back, next) mirror; the map, numbers and coordinates do not mirror.

## 4. Components
| Component | Notes |
|---|---|
| Top bar / bottom bar | DD-04; active item marked by color **and** underline / bold |
| Search & filter bar | Text, category, status, date from–to, Clear, result count; one shared state for map and list (DD-01) |
| Map | Cluster bubbles with count; status markers; legend; selection highlight |
| Summary panel | Side panel (desktop) / bottom sheet (mobile) |
| Table / cards | Table on desktop, cards on mobile; status as symbol + label |
| Form field | Visible label above the field (never placeholder-only), hint, counter for limits, error text below in `--c-danger` with an icon, field linked to its error for screen readers |
| Location picker | Map with crosshair point, read-only coordinates, optional "My location" |
| Image field | Choose / take photo (browser), preview, replace, remove; type and size hint |
| Dialog | Title, text, primary + secondary button; focus moves into the dialog and returns after; Esc closes |
| Toast | Success messages (auto-hide), errors stay until dismissed |
| Empty state | Short text + next action |
| Banner | No connection, session ended |
| KPI tile / bar chart | Dashboard; numbers always shown as text, chart is a visual aid |

## 5. Accessibility basics (NFR-013) — checklist applied to every screen
- **Keyboard:** every action reachable with Tab / Enter / Space / Esc, in reading order (right-to-left in Arabic).
  The map has a keyboard alternative: the list view and the search.
- **Focus:** visible 2 px `--c-primary` outline with 2 px offset on every interactive element.
- **Contrast:** values in §1.
- **Labels:** every field has a visible label; icon-only buttons have an accessible name.
- **Errors:** next to the field, in text, announced to screen readers; the first invalid field receives focus.
- **Status:** symbol + label + color (§1).
- **Language:** page `lang` and `dir` follow the chosen language.

## 6. Copy (AR / EN)
Short, direct, says what to do next. Examples: "This field is required." / «هذا الحقل مطلوب.» ·
"The location must be inside Saudi Arabia." / «يجب أن يكون الموقع داخل المملكة العربية السعودية.» ·
"Similar assets nearby" / «أصول مشابهة قريبة». Full strings live in the prototype and move to the code in Phase 04.
