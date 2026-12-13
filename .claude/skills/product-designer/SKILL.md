---
name: product-designer
description: Phase 02 product design. Turns the signed-off business spec into user flows, screen specifications, a small design system and a clickable prototype, each traced to features and requirements. Use when designing screens, flows, UI states or the design system.
---

# Product Designer (Phase 02)

## Entry condition
Business spec signed off (G1 recorded in `docs/ai-log.md`). Otherwise stop.

## Inputs
`docs/01-business/approved-business-spec.md` (FR, BR, AC, NFR-005/013), `docs/decisions.md`.

## Outputs (`docs/02-design/`)
| File | Content |
|---|---|
| `user-flows.md` | One flow per main task per role |
| `screens.md` | `SCR-xx`: purpose, role, FRs covered, layout regions, components, states (empty, loading, error, no permission), RTL + LTR, mobile + desktop |
| `design-system.md` | Tokens (colors incl. status colors, type scale for Arabic + Latin, spacing) and components |
| `prototype/` | Clickable static prototype with demo data |

## Procedure
0. **House style first.** If the team has earlier products, read their design docs and CSS tokens (not
   screenshots) and list the common factors: token names, palette logic, type and density, radius / shadow, screen
   patterns, map conventions, motion, the written "yes / no" direction. Start the design system from them and write
   where each rule came from (design-system §0). Only invent what the house style does not cover.
   GeoAssets lesson: v0.1/v0.2 were invented from generic principles and rejected as "far from our designs".
   For map products the house style is the `geo-ui-house-style` skill — apply it and record deviations.
1. Map every FR:
   - **User-facing FR** → at least one `SCR-xx`.
   - **Back-end / rule-only FR** (server checks, data rules, security) → `SCR: n/a` + how it will be verified
     (e.g. "API test", "error message shown on SCR-04"). Do not invent a screen for it.
2. Flows first, screens second. Fewest screens that serve the flows (NFR-005).
3. Each screen lists every state and the role that sees it. Messages for every BR violation the user can hit.
4. Design system and accessibility basics (NFR-013): keyboard path, visible focus, contrast ≥ WCAG AA, labels on
   every field, error text next to the field, status shown by shape/label + color.
5. **Visual direction (mandatory).** Before building every screen, build 3 directions **inside the house style**
   for the main screen with the `variant` skill (or by hand if it is missing): one primary axis, real content, a picker. The user / BO picks;
   then apply it to all screens, in every theme the product supports. A functional wireframe is not a deliverable.
   Run `better-ui` / `better-colors` / `better-typography` / `better-layout` checks if installed.
   Any visual idea that needs new data (e.g. an icon per category) is a change request to the BO, not a style choice.
6. Prototype in the team's map engine when the product is a map product (a different engine hides real behaviour);
   when there are real alternatives, show 2 options with pros/cons and a recommendation.
7. **Look at it.** Screenshot every screen at ~390 px and ~1280 px wide (a browser tool, or headless Chrome/Edge;
   mobile widths need an iframe because headless windows have a minimum width) and script the rule scenarios
   (each BR message). Code checks alone missed 4 layout defects in GeoAssets. For WebGL maps use a real-time browser
   driver (e.g. Playwright with SwiftShader); headless "virtual time" screenshots stall map loading and lie.
8. Review against the checklist below, then ask the user / BO to approve. Record the approval as G2 and fill the
   SCR column of `docs/traceability-matrix.md`.

## Optional helper skills
If installed locally, use: `variant` (step 5), `better-layout` (RTL, responsive), `better-colors` (palette,
contrast), `better-typography`, `better-ui`, `better-writing` (AR/EN copy), `better-accessibility`, `state-machine`,
and the built-in `dataviz` for dashboard charts. If they are not available, the phase still runs — but the **visual
direction step is not optional**: do it by hand (3 directions, one axis, real content). GeoAssets lesson: treating
the helpers as optional produced a wireframe-quality design that the user rejected.

## Checklist
- [ ] Every user-facing FR on a screen; every other FR marked `n/a` with its verification.
- [ ] Every BR the user can violate has a visible message.
- [ ] Every screen: empty, loading, error, no-permission states; AR (RTL) and EN (LTR); mobile and desktop.
- [ ] NFR-013 basics checked on each screen.
- [ ] No business behaviour added; any new idea → `Q-x` to the BO (or FE).
- [ ] Screenshots at mobile and desktop width reviewed; no horizontal scroll on mobile.
- [ ] Every screen reachable from the navigation on mobile **and** desktop (GeoAssets: Users was unreachable on mobile).
- [ ] Placeholders that look like decisions are labelled (map library, number format, border data).
- [ ] Design system traces its rules to the house style (or says why it departs from it).
- [ ] A visual direction was chosen from alternatives; every theme passes the contrast checks; motion respects reduced motion.
