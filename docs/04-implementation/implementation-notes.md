# Implementation notes (Phase 04)

What was built per task, deviations from the plan and why, and evidence. Status lives in
`docs/traceability-matrix.md` §E; this file holds the details behind it.

## T-01 — Runnable project skeleton (2026-12-14)

**Built**
- `GeoAssets.slnx`, `Directory.Build.props` (nullable, warnings as errors, NuGet lock files).
- `src/GeoAssets.Api` (assembly `GeoAssets`): minimal API, `GET /api/health`, Serilog JSON files in `LOG_DIR`
  (daily, 30 kept, ADR-0011), one `IExceptionHandler` → ProblemDetails with `code` + `traceId`, no stack (P-08);
  unknown `/api/*` → 404 ProblemDetails, other paths → SPA `index.html`.
- `shared/rules.json` (P-14) with the approved limits; read by `Domain/Rules.cs` (unknown keys refused) and `src/client/rules.ts`.
- Test-only routes under `/api/_test` (P-13): compiled only in Debug (`TEST_ENDPOINTS`) and mapped only in the
  `Testing` environment.
- `src/client`: React 19 + Vite 8, builds into `wwwroot`, dev proxy `/api` → `:5072`.
- Tests: xUnit + `WebApplicationFactory` (`ApiFactory`), Vitest, Playwright (Chromium; full matrix in T-29).

**Evidence**
| Check | Result |
|---|---|
| `dotnet test` | 5 passed (health 200; forced exception → 500 `SERVER_ERROR` + `traceId`, no stack in body, stack + same traceId in log; unknown API route → 404 problem; rules parity ×2) |
| `npm run check` | tsc + ESLint clean; Vitest 2 passed (rules parity, username pattern) |
| `npm run test:e2e` | 2 passed (SPA served by the ASP.NET process with `/api/health` 200; deep link falls back to SPA) |
| `dotnet build -c Release` · `dotnet format --verify-no-changes` | succeeded · no changes |

**Deviations and choices (no new dependency outside the ADRs)**
- **LocalDB database per test class** moves to T-02: there is no DbContext or migration to create it from yet.
  `ApiFactory` is the fixture it will extend.
- **Package versions.** `Serilog.AspNetCore` 10.0.0 / `Serilog.Sinks.File` 7.0.0, not the latest 11.x / 8.x: 11.x
  pulls `System.Text.Json` 11.0.0, which NuGet flags with two **high** advisories (GHSA-jhxf-6qff-p2jg,
  GHSA-mr7c-36pq-2g89); the 10.x line matches .NET 10 and restores clean.
- **TypeScript 6.0.3**, not 7.0: `typescript-eslint` 8.75 supports `<6.1`. ESLint needs `typescript-eslint`,
  `eslint-plugin-react-hooks` and `globals` to lint TS/React (all MIT); they are part of the ESLint tooling in ADR-0013.
- Template package `coverlet.collector` removed (not in ADR-0013; coverage is not a gate).
- Playwright's own Chromium build (v1259) downloaded with `npx playwright install chromium` (ADR-0013 tooling).
