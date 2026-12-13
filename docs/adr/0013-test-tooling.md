# 0013. Test tooling and quality gates

Status: proposed (G3)      Date: 2026-12-13      Related: all FR AC, NFR-002, NFR-007, NFR-013, NFR-014, NFR-015; methodology §3

## Context
Every AC becomes a test case (Phase 05); "UI or server" ACs need API tests; browsers: latest Chrome, Edge, Safari,
Firefox, desktop and mobile (NFR-007); accessibility basics (NFR-013); performance under defined conditions
(DEC-34). A task is Done only when its tests and the whole suite pass (methodology §3.3).

## Considered options
| Need | Chosen | Alternatives (why not) | Cost |
|---|---|---|---|
| Unit + API tests | **Vitest**; API through Fastify `inject()` (no network) | Jest (slower setup with ESM/TS; Vitest is the team's tool) | MIT |
| End-to-end (browser) | **Playwright**: Chromium, Firefox, WebKit engines + branded Chrome and Edge channels; phone viewports | Cypress (no WebKit / Safari engine; one tab) | Apache-2.0 |
| Accessibility | **axe-core via `@axe-core/playwright`** per screen + keyboard-path tests | Manual only (not repeatable) | MPL-2.0 |
| Performance | Playwright script with fixed network/CPU conditions and seeded data (tech spec §Performance) | Lighthouse only (measures a page, not "filter → results") | Free |
| Static checks | TypeScript strict + ESLint | — | MIT / Apache |

## Decision + why
As chosen above — the team's existing tools (`building_fix` uses Vitest, Playwright and axe-core), all free, and
they cover unit, API, browser, accessibility and timing in one `npm test` / `npm run test:e2e`.

## Consequences
- Gate per task: `npm run check` (types + lint + unit/API) green; E2E for the touched screens green.
- **Safari limit:** Playwright's WebKit is the Safari engine, not Safari itself. Real Safari (macOS / iPhone) needs
  an Apple device for the final NFR-007 run — open question for the BO (device access), see tech spec §Open questions.
