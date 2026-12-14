# Implementation hand-off (start of each Phase 04 session)

Read this first in every new implementation session (methodology §6.8: one session per milestone). Update it at the end of each session.

| | |
|---|---|
| Updated | 2026-12-14 |
| Gate | **G3 approved** (DEC-53). Implementation may start |
| Rules for the build | DEC-56 (parallel agents only where measured as worth it), DEC-57 (checkpoint after M0 + M1; no gate skipped), DEC-58 (changes documented; evidence before Done; bug closed only after retest) |
| Sources of truth | `docs/03-planning/technical-spec.md` (§4a patterns P-01…P-14), `docs/03-planning/tasks.md`, `docs/adr/`, `docs/traceability-matrix.md` |
| Skill | `developer` |

## State
- **Done:** nothing built yet.
- **Next:** M0, run sequentially: T-01 → T-02 → T-03 → T-04 → T-05. These are foundation tasks that every other task depends on, so M0 is not parallel.

## Prerequisites
| Item | State | Who |
|---|---|---|
| .NET 10 SDK | **Installed 2026-12-14**: SDK 10.0.405 + ASP.NET Core runtime 10.0.16 (winget, Microsoft installer, hash verified), with the user's approval | — |
| SQL Server LocalDB | Installed (SQL Server 2019, 15.0.4153) | — |
| Node.js | v22.23.3 installed. It is only used for the Vite build and Playwright | — |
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
