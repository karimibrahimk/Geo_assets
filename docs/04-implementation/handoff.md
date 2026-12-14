# Implementation hand-off (start of each Phase 04 session)

Read this first in every new implementation session (methodology §6.8: one session per milestone). Update it at the end of each session.

| | |
|---|---|
| Updated | 2026-12-14 |
| Gate | **G3 approved** (DEC-53). **CR-03 approved** (DEC-59): back end Node.js + Fastify + SQLite (ADR-0019) |
| Rules for the build | DEC-56 (parallel agents only where measured as worth it), DEC-57 (checkpoint after M0 + M1; no gate skipped), DEC-58 (changes documented; evidence before Done; bug closed only after retest) |
| Sources of truth | `docs/03-planning/technical-spec.md` v0.3 (§4a patterns P-01…P-14; read every .NET name through the ADR-0019 table), `docs/03-planning/tasks.md` v0.3, `docs/adr/`, `docs/traceability-matrix.md` |
| Skill | `developer` |

## State (2026-12-14, end of the long run)
- **Done:** M0…M7 except T-21: users, categories, assets (map, list, details, form, nearby, archive), search and filters, dashboard, dates, states, a11y, logs, security, texts, performance, package, T-36, T-37, T-39 (code). See `implementation-notes.md` and the matrix.
- **Suite:** `npm run check` → Vitest 283; `npm run test:e2e` → 86 (Chromium); `npm run test:e2e:matrix` → 348 / 350 (two timing races fixed afterwards).
- **Open (Ask first):** T-21 asset image needs `@fastify/multipart` + an image library (`sharp`); T-39 needs the real Esri key (BO / team lead); optional RTL-text plugin for the map labels; the delivery Node version.
- **Then:** G4 = T-21 done + `code-review` on the full change + a G4 row in `ai-log.md`. After G4: Phase 05 (`qa-tester`).

## Conventions set in M0 (follow them in every new task)
- **Every `/api` route** declares `{ config: { access: 'public' | 'user' | 'admin' } }`. The app does not start without it. Add each new route to `EXPECTED` in `tests/server/api/guard.test.ts`. The matrix test then checks it for anonymous, Viewer, Admin and deactivated callers.
- **Errors:** throw `DomainError(status, code, fieldErrors)` (`src/server/errors/problems.ts`); the client reads `ApiError.code` and field `errors`. Field codes per P-02 / BR-19 (`REQUIRED`, `TOO_SHORT`, `TOO_LONG`…).
- **Client calls** go only through `src/client/api.ts` (P-09). A 401 `SESSION_ENDED` sends the user to sign-in, and a 403 re-reads the role. `useSession()` gives `me`, `refresh()`, `signIn`, `signOut`.
- **Texts:** one typed dictionary module per feature in `src/client/i18n/` (`en: typeof ar`), merged in `i18n.tsx`.
- **Test data:** server tests use `startTestApp()` + `t.data` (`TestData`); E2E tests use `tests/e2e/helpers.ts` (`signedInAs`, `createUser`, `changeUser`), backed by the test-only routes in `src/server/testing/routes.ts` (never in the delivery build).
- **Per task:** red → green → `npm run check` + `npm run test:e2e` → implementation-notes section with evidence → matrix row Done → commit `T-xx: … (F-xx, FR-xxx)` with the Co-Authored-By line.

## Decisions waiting for the user
- `@fastify/multipart` and `sharp`, needed at T-21: **not approved yet** (ask before installing). Without a library the image cannot be re-oriented or stripped of hidden data (BR-10).
- Esri account for T-39 (DEC-55 approved; the account is not opened yet).
- The Node runtime for delivery (24 or 26 LTS), before release; development stays on Node 22.23.
- The senior manager's review: the exported Engineering Plan PDF predates CR-03 (it describes .NET). Regenerate it from spec v0.3 if it is sent again.
- Leftover LocalDB databases `GeoAssets`, `GeoAssets_E2E`, `GeoAssets_Design`: unused; drop only with the user's OK.

## Commands
`npm run check` (tsc + ESLint + Vitest) · `npm run test:e2e` (build + Playwright) · `npm run dev:server` + `npm run dev` · `npm run cli -- migrate | seed [--assets N] [--users N]` · `npm run build` + `npm start` · `node scripts/measure-session.cjs <transcript.jsonl>`.

## Prerequisites
| Item | State | Who |
|---|---|---|
| .NET 10 SDK | Installed 2026-12-14; **not used since CR-03** | — |
| SQL Server LocalDB | Installed; **not used since CR-03** (SQLite file instead) | — |
| Node.js | v22.23.3 installed: runs the server, the build and the tests (ADR-0019) | — |
| Esri Location Platform key (T-39) | Approved (DEC-55). The account is not opened yet | BO / team lead. The key goes in user secrets, never in git |

## Parallel plan (DEC-56), to decide at the end of M0
Candidate split after M0: **lane A** = M1 + M2 (users, categories); **lane B** = M3 (map and assets).

Files shared between the lanes, and how to avoid conflicts:
- `Program.cs` route registration: one line per feature group.
- i18n dictionaries: split them per feature in T-03.
- `api.ts`: done in M0.
- The DbContext: the whole schema is in T-02.

Measure for each lane: wall time, tokens, merge conflicts, rework, review time. Compare the result with sequential work in `ai-log.md`.

## Checkpoint after M0 + M1 (DEC-57)
1. Run `node scripts/measure-session.cjs <transcript>` over the M0 and M1 sessions.
2. Fill in actual vs estimate per task.
3. If actual / estimate > 1.2, re-forecast and tell the BO.
4. Also record the cache read per call. The goal is a drop from about 380k tokens per call (methodology §6.8).
