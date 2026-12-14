---
name: readiness-check
description: Gate at the end of Phase 03 (before the manager review and before any code). Verifies that every requirement and business rule is designed, decided and planned, and returns PASS / CONCERNS / FAIL. Use when asked if planning is complete or ready for review or implementation.
---

# Readiness Check (Gate G3)

Origin: BMAD `readiness-check`, simplified to "no orphans" (see `docs/methodology.md` §6).

## Checks
| # | Check |
|---|---|
| 1 | Every brief statement is covered by an F/FR (spec coverage table) |
| 2 | Every BR is tested by at least one AC (spec §8) |
| 3 | Nothing OPEN in the signed-off spec; Needs-study items have a proposed ADR sent to the BO |
| 4 | Every user-facing FR has a screen; every other FR is `n/a` with a stated verification |
| 5 | Every FR / NFR is covered by an ADR or a named component |
| 6 | Every MUST FR and every BR is covered by at least one task |
| 7 | Every task links F, FR, AC — or, for a non-functional task, the NFR and ADR it serves — and has a verification |
| 8 | Every accepted ADR lists considered options with cost |
| 9 | Tech spec sections that apply are filled, no TODO |
| 10 | The tech spec has the shared implementation patterns (the `tech-planner` list), and every pattern is used by at least one task |
| 11 | Every task has a **How** that answers checklist E1–E8 of `tech-planner` where they apply, or states n/a with a reason. Check **every** task that writes data or touches concurrency, files or shared UI state |
| 12 | Dependencies are split into build and test; the critical path is stated; the estimate covers the whole remaining cycle with ranges and is based on measured data |

## Verdict
- **PASS** — all checks pass.
- **CONCERNS** — only wording or optional detail missing (listed).
- **FAIL**: any gap in checks 1–7 or 10–11, each listed with the file to fix.

Origin of checks 10–12: G3 review 1 (DEC-52). Tasks linked to requirements were not enough; the manager asked that the *how* of each task be engineered before implementation.

Write `docs/03-planning/readiness-report.md` (date, check table with evidence, verdict, actions) and the G3 row in
`docs/ai-log.md`. On PASS, stop for the manager review.
