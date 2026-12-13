---
name: readiness-check
description: Gate at the end of GeoAssets Phase 03 (before the manager review and before any code). Verifies that every requirement is designed, decided and planned, and returns PASS / CONCERNS / FAIL. Use when asked if planning is complete or ready for review/implementation.
---

# Readiness Check (Gate G3)

Based on BMAD `readiness-check`, simplified to a "no orphans" rule.

## Checks
| # | Check | Source → target |
|---|---|---|
| 1 | Every brief bullet is covered | business-brief → F/FR |
| 2 | Every FR has 3–5 Given/When/Then AC | approved-business-spec |
| 3 | No OPEN item left in the approved spec | approved-business-spec, decisions.md |
| 4 | Every FR appears on at least one screen | FR → SCR |
| 5 | Every FR/NFR is covered by an ADR or component | coverage-matrix |
| 6 | Every FR is implemented by at least one task | FR → T |
| 7 | Every task links to F and has a verification | tasks.md |
| 8 | Every accepted ADR lists considered options | docs/adr |
| 9 | Tech spec has all template sections, no TODO | technical-spec.md |

## Verdict
- **PASS** — all checks pass.
- **CONCERNS** — only cosmetic issues (wording, missing optional detail). List them.
- **FAIL** — any orphan or missing link in checks 1–7. List each gap with the file to fix.

## Output
`docs/03-planning/readiness-report.md`: date, table of checks with result + evidence, verdict, actions.
Update the G3 row in `docs/ai-log.md`. On PASS, tell the user Phase 03 is ready for the manager review and stop.
