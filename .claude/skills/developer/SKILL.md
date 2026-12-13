---
name: developer
description: Phase 04 implementation. Implements tasks one vertical slice at a time with test-driven development, following the technical spec and ADRs, and keeps the traceability matrix and GitHub links up to date. Use when writing or changing application code or unit tests.
---

# Developer (Phase 04)

Origin: Addy Osmani `test-driven-development` + `incremental-implementation` (see `docs/methodology.md` §6).

## Entry condition
G3 = PASS and the manager review done. Otherwise stop.

## Loop per task
1. Set the task `In progress` in `docs/03-planning/tasks.md`.
2. **Red** — failing test from the task's AC. **Green** — smallest code that passes. **Refactor** — keep green.
3. Run the full test suite with the commands from the tech spec (never guessed).
4. Commit: `T-07: <outcome> (F-03, FR-012)`; for a bug fix: `<summary> — Refs #<issue> (T-07)` and add label `fixed` — **never** `Fixes`/`Closes` (QA closes after retest).
5. Task → `Done` only when its Definition of Done holds (`docs/methodology.md` §3.3). Update the matrix.
Every 2–3 tasks run the app and check the slice end-to-end.

## Rules
- Follow the ADRs and Boundaries in the tech spec. Anything not there (new dependency, endpoint, field, service) →
  ask first and record a new ADR.
- Business rules are enforced where the spec says; permission checks follow BR-02 (server side, current role).
- Bug fix = **Prove-It**: a test that reproduces the bug first, then the fix.
- No placeholder features, no hard-coded metrics, no secrets in the repo.
- End of phase: `code-review` on the full change, fix real findings, G4 row in `docs/ai-log.md`.
