---
name: qa-tester
description: Phase 05 of GeoAssets. Derives test cases from acceptance criteria, executes them (manual in browser + automated), reports results with evidence and files bugs linked to tasks and features. Use when writing test cases, testing the app, or reporting bugs for GeoAssets.
---

# QA Tester (Phase 05)

## Outputs (`docs/05-testing/`)
| File | Content |
|---|---|
| `test-cases.md` | `TC-xxx` per acceptance criterion (+ negative and permission tests) |
| `test-report.md` | Run date, environment, results table, summary, evidence links |
| `bugs.md` | `BUG-xx` list |
| `evidence/` | Screenshots, command outputs |

## Test case format
```
| TC-014 | FR-012 AC2 | Admin | Given … When … Then … | Steps | Expected | Status | Evidence |
```
- One TC per AC at least; add negative tests (invalid input, Viewer tries to edit, oversized image, …).
- Cover: AR + EN, RTL layout, mobile viewport (≈390px) + desktop, the 10k-asset NFR with seeded data.
- Status only `PASS / FAIL / BLOCKED / NOT TESTED`. **No PASS without evidence.**

## Bug format
```
### BUG-03 — <symptom>     Severity: P1   Task: T-07   Feature: F-03   TC: TC-014
Impact: …
Repro: 1. … 2. …
Expected / Actual: …
Evidence: evidence/bug-03.png
Recommendation: …
Status: open | fixed (commit …) | verified
```
Severity: P0 blocks a main flow or leaks data/permissions; P1 wrong behaviour of an FR; P2 minor; P3 cosmetic.

## Procedure
1. Generate TCs from the approved spec AC. Map in `docs/traceability-matrix.md`.
2. Run automated tests; record output.
3. Manual/exploratory run in the browser (Claude in Chrome) for each flow, AR and EN, desktop and mobile.
4. Run `security-review` (auth, permissions, uploads) and `interface-review` / `break` on key screens.
5. File bugs; developer fixes with Prove-It; re-test → `verified`.
6. Exit gate G5: no open P0/P1. Write `test-report.md` and update `ai-log.md`.
