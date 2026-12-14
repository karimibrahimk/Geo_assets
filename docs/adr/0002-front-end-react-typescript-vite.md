# 0002. Front end: React + TypeScript + Vite; styling from the approved design system

Status: **accepted 2026-12-14 (G3, DEC-53)**. History: proposed (G3) — revised 2026-12-14: unchanged by the move to .NET (company front-end standard is React); Vite builds into the ASP.NET Core `wwwroot`, and in development Vite proxies `/api` to Kestrel      Date: 2026-12-13      Related: FR-050, FR-060, NFR-005, NFR-007, NFR-013; design v1.0

## Context
The approved design (G2) is a clickable vanilla-JS prototype plus `design-system.md` (tokens, light/dark, RTL).
The build needs routing, forms with field errors, a map screen whose filters, list, KPI tiles and map stay in sync,
and two languages with RTL/LTR.

## Considered options
| Option | Pros | Cons | Cost / licence | Effort |
|---|---|---|---|---|
| **A. React 19 + TypeScript + Vite** | Team standard (`building_fix`, `mosque_manage`); typed; component reuse across 9 screens; big ecosystem | Framework to learn for newcomers (not for this team) | MIT | Low |
| B. Grow the vanilla prototype into the product | No framework; prototype already exists | Prototype is one file with demo-only shortcuts; no types; state sync by hand gets fragile | — | Medium, rising |
| C. Vue / Svelte | Small, pleasant | Not the team's stack → slower, less reuse | MIT | Medium |

Styling: **plain CSS with the design-system tokens** (CSS variables, logical properties, `[data-theme=dark]`) —
ported from the approved prototype, which is already reviewed and contrast-checked — vs. Tailwind (team uses it
elsewhere, but re-expressing the approved tokens in utility classes is extra work with no gain here).

## Decision + why
**A**, with plain CSS from the design system. Familiar stack, typed, and the approved look is reused as is.
Libraries kept to what a need justifies: `react-router` (routes), `maplibre-gl` (ADR-0005). No UI kit, no
state library (React state + one shared filter context), no i18n library (ADR-0015).

## Consequences
- Good: design tokens and screen patterns map 1:1; less code than a UI kit.
- Bad: components (dialog, table, toast) written by us — small, but must meet NFR-013 (tested, ADR-0013).
