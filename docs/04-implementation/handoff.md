# Implementation hand-off (start of each Phase 04 session)

Read this first in every new implementation session (methodology §6.8: one session per milestone). Update it at the end of each session.

| | |
|---|---|
| Updated | 2026-12-14 |
| Gate | **G3 approved** (DEC-53). **CR-03 approved** (DEC-59): back end Node.js + Fastify + SQLite (ADR-0019) |
| Rules for the build | DEC-56 (parallel agents only where measured as worth it), DEC-57 (checkpoint after M0 + M1; no gate skipped), DEC-58 (changes documented; evidence before Done; bug closed only after retest) |
| Sources of truth | `docs/03-planning/technical-spec.md` v0.3 (§4a patterns P-01…P-14; read every .NET name through the ADR-0019 table), `docs/03-planning/tasks.md` v0.3, `docs/adr/`, `docs/traceability-matrix.md` |
| Skill | `developer` |

## State (end of session 2026-12-14)
- **Done (Node.js, CR-03), M0 complete:** T-01 skeleton (`2037623`), T-02 SQLite schema, migrations, seed, builders (`88a1ea1`), T-03 app shell, tokens, AR/EN, light/dark (`9cc01f5`; ADR-0020), T-04 sign in / sign out (`28f6ede`), T-05 server guard and permission matrix (`5a88e81`). Evidence in `implementation-notes.md`.
- **Suite at hand-off:** `npm run check` → Vitest 93 passed; `npm run test:e2e` → 14 passed (each run 3 times, all green).
- **Measured pace (M0):** about 1.2 h wall time against the 2.6 h estimate (`node scripts/measure-session.cjs <transcript>`). Not yet a basis for re-planning: M0 was a rebuild, and the formal re-forecast is the DEC-57 checkpoint after M1. Remaining by the plan: about 18 h (implementation 10.9 h + QA 3.5 h + bugs 2.5 h + release 1 h).
- **First thing in the next session:** ask the user to decide the DEC-56 question: **M1 in sequence (recommended: gives clean numbers for the DEC-57 checkpoint) or the two parallel lanes now** (below).
- **Then M1:** T-06 users list and create → T-07 edit name and role → T-08 deactivate / reactivate (last-Admin guard; delete the user's sessions in the same transaction) → T-09 reset password. Then the DEC-57 checkpoint.

## Conventions set in M0 (follow them in every new task)
- **Every `/api` route** declares `{ config: { access: 'public' | 'user' | 'admin' } }`. The app does not start without it. Add each new route to `EXPECTED` in `tests/server/api/guard.test.ts`. The matrix test then checks it for anonymous, Viewer, Admin and deactivated callers.
- **Errors:** throw `DomainError(status, code, fieldErrors)` (`src/server/errors/problems.ts`); the client reads `ApiError.code` and field `errors`. Field codes per P-02 / BR-19 (`REQUIRED`, `TOO_SHORT`, `TOO_LONG`…).
- **Client calls** go only through `src/client/api.ts` (P-09). A 401 `SESSION_ENDED` sends the user to sign-in, and a 403 re-reads the role. `useSession()` gives `me`, `refresh()`, `signIn`, `signOut`.
- **Texts:** one typed dictionary module per feature in `src/client/i18n/` (`en: typeof ar`), merged in `i18n.tsx`.
- **Test data:** server tests use `startTestApp()` + `t.data` (`TestData`); E2E tests use `tests/e2e/helpers.ts` (`signedInAs`, `createUser`, `changeUser`), backed by the test-only routes in `src/server/testing/routes.ts` (never in the delivery build).
- **Per task:** red → green → `npm run check` + `npm run test:e2e` → implementation-notes section with evidence → matrix row Done → commit `T-xx: … (F-xx, FR-xxx)` with the Co-Authored-By line.

## Decisions waiting for the user
- DEC-56: M1 in sequence or parallel lanes now (above).
- `@fastify/multipart` and `sharp`, needed at T-21: not approved yet (ask before installing).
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
