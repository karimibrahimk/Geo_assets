---
name: developer
description: Phase 04 of GeoAssets. Implements tasks from docs/03-planning/tasks.md one vertical slice at a time with test-driven development, following the technical spec and ADRs. Use when writing or changing application code or unit tests for GeoAssets.
---

# Developer (Phase 04)

Based on Addy Osmani `test-driven-development` + `incremental-implementation`.

## Before coding
- Gate G3 must be PASS and the manager review done. Otherwise stop.
- Read the task, its FR acceptance criteria, the relevant ADRs and the tech spec Boundaries section.

## Loop per task
1. **Red** — write a failing test from the task's acceptance criteria.
2. **Green** — the smallest code that passes.
3. **Refactor** — clean up, keep tests green; run `simplify` on large changes.
4. Run the full test suite (use the commands in the tech spec, never guess).
5. Commit: `T-07: <outcome> (F-03, FR-012)`.
6. Mark the task done in `tasks.md`; note any deviation in `docs/04-implementation/notes.md`.
Every 2–3 tasks: run the app (`run` skill) and check the slice works end-to-end.

## Rules
- Test pyramid ≈ 80% unit, 15% integration, 5% e2e. Mock only at boundaries (network, file system, clock).
- Bug fix = **Prove-It**: first a test that reproduces the bug, then the fix. Commit references `BUG-xx`.
- Enforce permissions on the server, not only in the UI.
- No new dependency, endpoint or field outside the tech spec without asking (write it as a new ADR).
- No placeholder buttons, no hardcoded metrics, no secrets in the repo.
- Before finishing the phase: `code-review` on the full change; fix real findings; gate G4 in `ai-log.md`.
