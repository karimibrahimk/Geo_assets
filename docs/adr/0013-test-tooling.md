# 0013. Test tooling and quality gates

Status: **accepted 2026-12-14 (G3, DEC-53)**. History: proposed (G3). Revised 2026-12-14 for ASP.NET Core and SQL Server (ADR-0016, ADR-0017), and the Safari rule (DEC-51).
Date: 2026-12-13
Related: all FR AC, NFR-002, NFR-007, NFR-012, NFR-013, NFR-014, NFR-015, DEC-51; methodology §3

## Context
- Every AC becomes a test case in Phase 05.
- "UI or server" ACs need API tests.
- Concurrency (DEC-48) and the last-Admin rule (BR-03) need tests with **parallel requests against a real database**.
- Browsers: latest Chrome, Edge, Safari and Firefox, on desktop and mobile (NFR-007).
- Accessibility basics (NFR-013), and timing under defined conditions (DEC-34).

## Considered options
| Need | Chosen | Alternatives (why not) | Cost |
|---|---|---|---|
| Server unit tests | **xUnit** (pure functions: rules, fold, distance, dates, image signature) | NUnit / MSTest: either works; xUnit is the ASP.NET Core default | Apache-2.0 |
| API tests | **xUnit + `WebApplicationFactory`** (in-process). A **real LocalDB database** per test class: created from the migrations, dropped at the end | EF in-memory provider: no transactions, locks or unique errors, so concurrency tests would give false passes | MIT |
| Assertions | xUnit `Assert` | FluentAssertions v8 needs a paid licence for commercial use | — |
| Client unit tests | **Vitest** (fold vectors, filter-state parsing, date field) | Jest: slower setup with ESM and TS | MIT |
| End-to-end | **Playwright (Node)**: Chromium, Firefox and WebKit engines, plus the branded Chrome and Edge channels; phone viewports | Playwright for .NET works too, but the team's E2E tooling and the prototype review script are Node-based | Apache-2.0 |
| Accessibility | **`@axe-core/playwright`** on each screen, plus keyboard-path tests | Manual only: not repeatable | MPL-2.0 |
| Performance | Playwright script with fixed network and CPU conditions and seeded data (tech spec §8) | Lighthouse only: measures a page, not "filter → results" | Free |
| Static checks | C#: nullable enabled + warnings as errors. TS: strict + ESLint | — | Free |

## Decision + why
As chosen above. The tools are free. A real database is used where behaviour depends on the database.

## Consequences
- **Gate per task:**
  - `dotnet test` and `npm run check` are green;
  - the E2E tests for the screens the task touches are green.
- **Concurrency tests** start two requests with `Task.WhenAll` on separate clients. They assert that exactly one wins and that the database state is valid afterwards (tech spec P-04, P-05).
- **Safari (DEC-51):**
  - The final NFR-007 run uses a real Mac or iPhone if one is available.
  - If not, WebKit is used, and the test report states that **real Safari was not tested**.
  - A WebKit pass is **not** counted as Safari evidence.
