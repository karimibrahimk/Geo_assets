# Readiness Report — Gate G3 (end of Engineering Planning)

| | |
|---|---|
| Version | 2: after G3 review 1 (DEC-48…52) |
| Date | 2026-12-14 |
| Skill | `readiness-check` v2. Checks 10–12 were added after DEC-52: task-level engineering completeness |
| Inputs | approved-business-spec v1.3 · design v1.0.1 + design-verification.md · technical-spec v0.2 · ADR-0001…0018 · tasks v0.2 · traceability matrix |
| **Verdict** | **PASS: ready for the final G3 review.** One BO decision is open (ADR-0005, Esri account). It blocks only the conditional task T-39; without it, the approved fallback (streets) applies |

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Every brief statement is covered by an F/FR | PASS | Spec coverage table (G1). Spec v1.3 adds no brief items |
| 2 | Every BR is tested by at least one AC | PASS | Spec §8 (19 / 19). Trimming (BR-17, DEC-49) is tested by the field tests of T-04 / T-06 / T-10 / T-16 |
| 3 | Nothing OPEN in the signed spec; Needs-study items have a proposed ADR sent to the BO | PASS | NFR-012 is Core with AC1–AC4 (DEC-48). No "Needs study" item is left |
| 4 | Every user-facing FR has a screen; every other FR is `n/a` with a verification | PASS | screens.md §3; design-verification (unchanged since v1) |
| 5 | Every FR / NFR is covered by an ADR or a named component | PASS | Matrix ADR column updated for ADR-0016 / 0017 / 0018; technical-spec §2 |
| 6 | Every MUST FR and every BR is covered by at least one task | PASS | Script check (2026-12-14): 37 / 37 FRs (FR-043 Dropped), 19 / 19 BRs, 15 / 15 NFRs, 119 / 119 AC referenced by a task |
| 7 | Every task links F, FR and AC (or NFR + ADR) and has a verification | PASS | 39 / 39 task IDs: 36 core + T-39 conditional + T-36 COULD + T-38 Dropped. Each has Verification, Build deps and Test deps |
| 8 | Every ADR lists considered options with cost | PASS | 18 / 18 ADRs. 0003 and 0004 are superseded, with their studies kept |
| 9 | The tech spec sections that apply are filled, with no TODO | PASS | technical-spec v0.2 §1–14 + §4a. No TODO / TBD |
| 10 | The tech spec has the shared implementation patterns, and every pattern is used by a task | PASS | P-01…P-14 defined. Script: 14 / 14 referenced by tasks |
| 11 | Every task's **How** answers E1–E8 where they apply | PASS | All 39 have a How. Reviewed one by one: every data-writing task (T-02, T-04, T-06…T-12, T-16…T-21, T-37) names its transaction, constraint guard, concurrency rule (P-03 / P-04 / P-05 / P-06), error codes (P-08) and a parallel test where a race exists (T-06, T-08, T-12, T-16, T-37). Files: T-21 (P-07). Shared UI state: T-22…T-25 (P-10) |
| 12 | Build / test dependencies split, critical path stated, whole-cycle estimate from measured data | PASS | tasks.md: the build / test table; critical path 7.5 h of 13.5 h; whole cycle 20.5 h (range 16.3–26.2 h) based on `measure-session.cjs` data, with a re-forecast checkpoint after M0 + M1 |

## G3 review 1 follow-ups (DEC-52) → where each one is answered
| # | Request | Answer |
|---|---|---|
| 1 | Engineering detail for every task | tasks.md v0.2 (**How** per task) + technical-spec §4a P-01…P-14 |
| 2 | Improve `tech-planner` / `readiness-check` | `tech-planner`: the patterns list, checklist E1–E8, measured estimates. `readiness-check`: checks 10–12 |
| 3 | Fastify vs .NET | ADR-0016 (team skills, company standard, maintenance). Decision: ASP.NET Core on .NET 10 LTS |
| 4 | Oracle + the impact of a future database change | ADR-0017 (Oracle Free rejected: no security patches, 12 GB cap). Impact table: about 1 day to change the provider |
| 5 | Esri licence | ADR-0005: keyless use is **not permitted**. The keyed free tier with a hard cap is recommended, **needs BO approval**; the fallback is streets |
| 6 | Bounding box + haversine; 9.9 / 10 / 10.1 m | ADR-0018 (box from latitude and distance; 8 directions × 3 latitudes; a regression test for the old box) |
| 7 | Consistency between the database and the files | ADR-0009 + P-07 (order of steps, failure table, sweeper, version check) |
| 8 | Estimates, dependencies, critical path, whole cycle | tasks.md §Order and §Estimates |
| 9 | Skills / efficiency / re-read context | ai-log "G3 review 1: measured" + methodology §6.8 |

## Waiting for a decision
| Item | Decision | If not approved |
|---|---|---|
| ADR-0005 | Free ArcGIS Location Platform account + key for satellite (pay-as-you-go off, so no bill is possible); who opens it | Streets are the default basemap; T-39 is Dropped |
| Option P (tasks.md §Estimates) | Run parallel agents after M0 to save about 3–4 h of wall time, at about 20–30% more tokens | One agent, sequential (estimate 20.5 h) |

## Next step
Stop for the **final G3 review**. No implementation before explicit approval (DEC-43, DEC-52).
