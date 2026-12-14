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

## T-02 — Database, migrations, seed and test builders (2026-12-14)

**Built**
- `Data/`: entities and `GeoAssetsDb` exactly as tech spec §3 — `…Key` unique indexes, `NameAr` binary collation,
  CHECKs on `Role` and `Status`, FKs with NO ACTION, `AssetNumberSeq`, `Version` concurrency tokens,
  `decimal(10,7)` coordinates, the 4 asset indexes, filtered unique `CreateRequestId`, compatibility level 150.
  Migration `Initial`. `AssetNumbers.NextAsync` is the one access to the sequence.
- `GeoAssets migrate` and `GeoAssets seed [--assets N] [--users N]` (`Cli/`); `MigrationGuard` refuses to start the
  web app while migrations are pending and logs why (ADR-0014).
- Seed: the 3 FR-024 categories (AR names as in the approved prototype), demo `admin` / `viewer` with generated
  passwords printed once to the console (never logged), N active + N/20 archived assets near 16 KSA cities, each
  point checked against the border; numbers reserved in one `sp_sequence_get_range` call.
- Domain pieces the seed needs, each with tests: `SearchFold` (ADR-0012), `AssetNumberFormat` (ADR-0008),
  `RiyadhDate` (P-11), `KsaBorder` (ADR-0006), `Passwords` (ADR-0007: PBKDF2-HMAC-SHA512, 220,000 iterations).
- Shared vectors (P-14): `shared/fold-cases.json`, `shared/ksa-points.json`. Border file `data/ksa-adm0.geojson`
  (geoBoundaries, ODbL; source and hash in `data/README.md`).
- Tests: `ApiFactory` now creates `GeoAssets_Test_{guid}` from the migrations per test class and drops it;
  builders `Given.Admin/Viewer/Category/Asset` (P-13) over `Testing/TestData`, which also backs the test-only
  seeding routes `POST /api/_test/{users,categories,assets}` for E2E. E2E uses its own `GeoAssets_E2E` database.

**Evidence**
| Check | Result |
|---|---|
| `dotnet test` | 48 passed, 3 runs in a row (constraints: username any-case 2601, `NameAr` exact 2601 with أ ≠ ا, `NameEnKey` 2601, missing category 547, category in use 547, status CHECK 547, role CHECK 547; migrate twice = no change; refuse start with pending migrations; sequence format + 8 parallel creates distinct; seed: 3 categories AR+EN once, demo users once, assets inside KSA with correct `SearchKey`; fold 13 vectors; KSA 11 points; number format; Riyadh date 23:59 / 00:01; hash format) |
| `GeoAssets migrate` ×2 on dev LocalDB | "Applied 1 migration(s): …_Initial", then "No pending migrations; the database is up to date." |
| `GeoAssets seed --assets 10000 --users 48` | **10,000 active + 500 archived in 6.3 s** (7.9 s process); numbers `A-000001…A-010500`; 50 accounts; Arabic names stored correctly (sqlcmd) |
| `npm run check` · `npm run test:e2e` | green · 2 passed (server migrates its own E2E database first) |
| `dotnet build -c Release` | succeeded; `GeoAssets.dll` (Release) has 0 occurrences of the test routes / `TestData` (Debug: present) |
| Leftover test databases | none (`sys.databases` has no `GeoAssets_Test_%` after the runs) |

**Deviations and choices**
- **Work pulled forward from later tasks, because the seed needs it:** the fold (T-23 adds the TypeScript copy and
  the search), the KSA check (T-17 wires it into the API validation and adds the UI check) and the password hasher
  (T-04 uses it for sign-in). Each is in `Domain/` or `Auth/` with its tests now; later tasks reuse it.
- **Border as published:** the polygon follows the coastline; territorial waters are not included (ADR-0006 asked
  to confirm this). All ADR-0006 points pass with a land point on the Jeddah corniche; a point 200 m offshore is
  outside. A pier or offshore asset would be refused. Stated in `data/README.md`; goes into the run guide (T-35).
  If the BO needs offshore assets, that is a new question, not something to decide here.
- **Seed options:** `--users N` added next to `--assets N` so the §8 runs (50 / 250 accounts) can be seeded; the
  default of 200 assets is an engineering choice for a quick demo, not a business number. Volume accounts share
  one random password hash that is never printed (they exist only for counts).
- `Microsoft.EntityFrameworkCore.Design` (MIT, build-time only, `PrivateAssets=all`) and the local `dotnet-ef` tool
  are needed to create migrations; `Microsoft.Extensions.Identity.Core` comes with the ASP.NET Core framework, no
  package. `Microsoft.Extensions.TimeProvider.Testing` 10.11.1 added to tests (P-11).
- **Defects found by the tests and fixed before commit:** EF wraps raw SQL in a sub-query, which SQL Server refuses
  for `NEXT VALUE FOR` → plain ADO command; Serilog's `AddSerilog` replaced the global logger, so parallel test
  hosts wrote into each other's log files → `preserveStaticLogger: true`.
- Tests are Debug-only (they use the builders); the solution skips the test project in Release builds.
- The demo passwords of the dev database were kept out of the session transcript on purpose. To get new ones, drop
  the dev database (`GeoAssets`) and run `migrate` + `seed` again in your own terminal.
