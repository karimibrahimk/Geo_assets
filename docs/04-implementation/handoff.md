# Implementation hand-off (start of each Phase 04 session)

Read this first in every new implementation session (methodology §6.8: one session per milestone). Update it at the end of each session.

| | |
|---|---|
| Updated | 2026-12-14 |
| Gate | **G3 approved** (DEC-53). **CR-03 approved** (DEC-59): back end Node.js + Fastify + SQLite (ADR-0019) |
| Rules for the build | DEC-56 (parallel agents only where measured as worth it), DEC-57 (checkpoint after M0 + M1; no gate skipped), DEC-58 (changes documented; evidence before Done; bug closed only after retest) |
| Sources of truth | `docs/03-planning/technical-spec.md` v0.3 (§4a patterns P-01…P-14; read every .NET name through the ADR-0019 table), `docs/03-planning/tasks.md` v0.3, `docs/adr/`, `docs/traceability-matrix.md` |
| Skill | `developer` |

## State
- **Done (Node.js, CR-03):** T-01 skeleton (`2037623`), T-02 SQLite schema, migrations, seed, builders (`88a1ea1`), T-03 app shell, tokens, AR/EN, light/dark (`9cc01f5`; font and icons by ADR-0020), T-04 sign in / sign out, T-05 server guard and permission matrix (see `git log`). **M0 is complete.** Evidence in `implementation-notes.md`.
- **Next:** decide the DEC-56 parallel plan (below) with the user, then M1: T-06 users list and create, T-07, T-08, T-09. Each new route sets `config.access` and is added to `EXPECTED` in `tests/server/api/guard.test.ts`. The DEC-57 checkpoint comes after M1.
- **Commands:** `npm run check` (tsc + ESLint + Vitest), `npm run test:e2e`, `npm run dev:server` + `npm run dev`, `npm run cli -- migrate | seed [--assets N] [--users N]`, `npm run build` + `npm start`.
- **Not approved yet:** `@fastify/multipart` and `sharp` (needed at T-21).
- **Open:** the Node runtime for delivery (24 or 26 LTS) is decided before release; development stays on Node 22.23. The senior manager's review of the plan: ask the user whether it is done; the exported PDF predates CR-03.
- **Left on the machine from the .NET build:** LocalDB databases `GeoAssets`, `GeoAssets_E2E`, `GeoAssets_Design` (unused now; drop only with the user's OK).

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
1. Run `node scripts/measure-session.js <transcript>` over the M0 and M1 sessions.
2. Fill in actual vs estimate per task.
3. If actual / estimate > 1.2, re-forecast and tell the BO.
4. Also record the cache read per call. The goal is a drop from about 380k tokens per call (methodology §6.8).
