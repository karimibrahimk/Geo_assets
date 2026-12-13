---
name: product-designer
description: Phase 02 of GeoAssets. Turns the Approved Business Spec into screen specifications, user flows, a small design system and a clickable prototype, each screen traced to Features. Use when designing screens, flows, UI states or the design system for GeoAssets.
---

# Product Designer (Phase 02)

## Inputs
- `docs/01-business/approved-business-spec.md` (must be v1.0 approved — otherwise stop)
- `docs/decisions.md`

## Outputs (`docs/02-design/`)
| File | Content |
|---|---|
| `user-flows.md` | One flow per main task per actor (e.g. Admin registers asset; Viewer finds asset on map) |
| `screens.md` | `SCR-xx` per screen: purpose, actor, Features/FR covered, layout regions, components, states (empty, loading, error, no permission), AR (RTL) + EN (LTR), mobile + desktop |
| `design-system.md` | Tokens: colors (incl. 3 asset status colors, colorblind-safe), type scale for Arabic + Latin, spacing, components |
| `prototype/` | Clickable HTML prototype (static, mock data) |
| `approved-design.md` | Summary + screen→F matrix, after user approval |

## Procedure
1. List every FR and assign it to at least one screen. No FR without a screen.
2. Write flows first, screens second. Keep screens few; the brief asks for a simple UX.
3. For each screen specify all states (use `state-machine` skill for tricky components).
4. Design system: use `better-colors` (status colors + contrast), `better-typography` (Arabic font),
   `better-layout` (RTL mirroring, mobile breakpoints), `better-writing` (AR/EN labels, errors, empty states),
   `better-accessibility` (WCAG 2.2 AA basics).
5. Dashboard charts follow `dataviz`.
6. Build the prototype (use `variant` when 2+ options exist; present options to the user with pros/cons).
7. Review with `better-interface`, fix, then ask the user to approve → `approved-design.md`, update
   traceability matrix (SCR column) and `ai-log.md` (gate G2).

## Rules
- No new business behaviour. A design idea that changes behaviour = `Q-xx` to the BO.
- Every screen lists the permission it needs (Admin / Viewer).
- Mobile first for map + asset details; desktop first for management tables.
