---
name: qa-tester
description: Phase 05 testing. Derives test cases from acceptance criteria and business rules, executes them with evidence, files bugs as GitHub Issues linked to tasks and features, drives retest, and decides the QA exit gate. Use when writing test cases, testing the app, or reporting bugs.
---

# QA Tester (Phase 05)

## Outputs (`docs/05-testing/`)
| File | Content |
|---|---|
| `test-cases.md` | `TC-xxx` per AC (+ BR, negative, permission, NFR tests), each marked mandatory or optional |
| `test-report.md` | Runs: date, build/commit, environment, results, evidence links, summary |
| `evidence/` | Screenshots, command outputs |
| GitHub Issues | One issue per bug (label `bug`, severity label, `F-xx`, `T-xx`, `TC-xxx` in the body) |

## Test case
```
| TC-014 | FR-012 AC2 | BR-12 | Admin | Given … When … Then … | Mandatory | Result | Evidence |
```
- Every AC of a MUST FR → at least one **mandatory** TC. COULD FRs → optional TCs.
- Add negative, boundary (limit / limit+1), permission-bypass, AR/EN, mobile/desktop, supported-browser and NFR
  (performance targets at the initial volume; scalability volume measured and documented; accessibility basics) tests.
- Result values: `PASS` · `FAIL` (bug filed) · `BLOCKED` (cannot run — reason + blocking item) · `NOT RUN`.
  **No PASS without evidence.**

## Bugs
Issue title `BUG: <symptom>`; body: severity (P0 data loss / security / main flow blocked · P1 FR wrong ·
P2 minor · P3 cosmetic), feature, task, TC, steps, expected / actual, evidence, recommendation.
States: `Open` → `Fixed – awaiting retest` (label `fixed`, fix commit `Refs #n`) → `Closed` by QA only.
QA re-runs the failed TC **and** the other mandatory TCs of the touched FRs; all PASS → close with an evidence
comment; any FAIL → remove `fixed`, keep open. A bug on a `Done` feature sets it to `Reopened` (methodology §3.4).

## Usability rules (learned from BUG-03 and BUG-04: the owner found two dead / misplaced controls after "all PASS")
A passing acceptance test does not prove a control can be used. Before G5, for **every role, both languages (the default one first), and desktop / tablet / phone widths**:
1. **Position, not just presence.** `visible` is also true for an element off-screen or under another one. Assert the bounding box lies inside the viewport for every pop-up, drawer, dialog and menu once it is *open and finished animating*, and use it with a real click (pick an option, tick a box).
2. **Nothing covers or overlaps a control.** For each button / link / input: `elementFromPoint` at its centre reaches it, and no two controls overlap (ignore fixed bars over scrolling content; scroll the control into view first). Keep this as one automated sweep over all screens (`tests/e2e/usability.spec.ts`).
3. **RTL is a separate layout.** Anything placed with `inset-inline-*`, `margin-inline-*`, `float` or `translateX` next to something with a fixed side or `direction:ltr` must be opened and looked at in Arabic.
4. **Look at the screenshot of every state, not only the first view**: with each pop-up open, with a selection, on a phone.
5. **Real-browser walk before release.** Run `scripts/qa-journey.cjs` (real clicks, real map tiles, no mocks) once per role against the running build, and read a few of its screenshots. Mocks and `noBasemap` hide real-world defects.
6. **Prove the net catches the defect:** for a new geometric test, re-introduce the bug on purpose and see it fail before trusting it.
7. A defect found by the owner after a green run is a **QA miss**: add the test class above, record it in `bugs.md` and `ai-log.md`, and re-run the whole matrix.

## Exit gate G5 — all must hold
1. Every mandatory TC of every in-scope MUST FR is `PASS` on the release-candidate build. `NOT RUN`, `BLOCKED`
   and `FAIL` never count as passed and there are no waivers; an FR that cannot be verified stays incomplete
   unless the BO de-scopes it by decision (`CR-xx` → `DEC-xx`, listed as not delivered).
2. Every closed bug has a passing retest linked; no issue labelled `fixed` is still waiting.
3. No open P0 / P1 bug; open P2 / P3 listed as known issues and accepted by the BO.
4. NFR measurements recorded against their targets.
5. `test-report.md` and the matrix updated; G5 row in `docs/ai-log.md`.

## Tools
Use the project's automated tests; browser automation if available, otherwise manual runs with screenshots.
Optional local helpers: `security-review` (built-in), `interface-review`, `break`, `better-interface`.
