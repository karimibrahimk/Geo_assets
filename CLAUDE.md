# GeoAssets — Working Rules for the AI

This project is an AI-assisted SDLC exercise. **Process quality is evaluated as much as the product.**
Read `docs/00-brief/assignment-and-manager-guidance.md` before any work.

## Language
- Chat with the user: Arabic (Egyptian), technical terms in English.
- All project documents: English. Questions sent to the Business Owner: Arabic.

## Phase gates (never skip)
| Phase | Skill | Gate to leave the phase |
|---|---|---|
| 01 Business Analysis | `business-analyst` | Nothing OPEN + BO signs off the business spec (G1) |
| 02 Product Design | `product-designer` (optional local helpers: `better-*`, `variant`) | Every user-facing FR on a screen, others `n/a` + verification; BO/user approval (G2) |
| 03 Planning | `tech-planner` → `readiness-check` | Readiness = PASS → **stop for manager review** (G3) |
| 04 Implementation | `developer` (+ `run`, `simplify`, `code-review`) | Every task meets its Definition of Done, suite green (G4) |
| 05 Testing | `qa-tester` (+ `security-review`) | Every mandatory TC of every in-scope MUST FR = PASS (NOT RUN / BLOCKED / FAIL never count; only a BO de-scope DEC removes an FR), no open P0/P1, NFRs measured (G5) |
| 06 Release | `release-manager` | Readiness checklist holds; build artifacts per tech spec; release notes (G6) |

A phase starts only when the previous phase's gate is met. Record the gate result in `docs/ai-log.md`.

## IDs and traceability
| Prefix | Meaning | Links to |
|---|---|---|
| `F-xx` | Feature | brief section |
| `BR-xx` | Business rule (written once, may affect several features) | DEC / brief; F, FR |
| `FR-xxx` / `NFR-xxx` | Functional / non-functional requirement (+ its AC) | F, BR |
| `Q-xx` / `C-x` | Question to BO / interpretation to confirm | FR |
| `DEC-xx` | Business decision by BO | Q, review, C |
| `CR-xx` | Change request after sign-off | DEC, impacted items |
| `ADR-NNNN` | Technical decision (ours; cost → BO approval) | FR / NFR |
| `SCR-xx` | Screen (`n/a` for back-end / rule-only FRs) | FR |
| `T-xx` | Task | F, FR, AC |
| `TC-xxx` | Test case (mandatory / optional) | FR AC, BR |
| `#n` | Bug = GitHub Issue (label `bug`) | T, F, TC |
| `REL-x` | Release (git tag) | F shipped |

IDs are **never renumbered or reused**. Removed items are marked `Dropped` with a reason.
`docs/traceability-matrix.md` is the status tracker (features, tasks, tests, bugs, CRs) — see `docs/methodology.md` §3–5.

## Boundaries
**Always**
- Trace every statement in a spec to the brief, a `DEC-xx`, or an `ADR-NNNN`.
- Write the "why" for every decision.
- Log phase start/end, time, and notable AI corrections in `docs/ai-log.md`.
- Keep things simple; prefer the smallest solution that meets the requirement.

**Ask first**
- Anything that changes business behaviour not stated in the brief → write it as `Q-xx`, do not decide.
- Adding a dependency or service not listed in the Technical Spec.
- Changing an approved document → change request (`CR-xx`, methodology §5), new version, never silent edits.

**Never**
- Invent business rules, numbers or fields ("assumptions"). Mark them `OPEN` instead.
- Mark a test `PASS` without evidence (command output, screenshot).
- Install third-party skills/plugins or run their scripts without the user's approval.
- Work on Epics / governance (deferred by the manager).

## Repository map
```
docs/00-brief/        original brief + assignment (read-only)
docs/01-business/     analysis, features, questions-for-bo, approved spec
docs/02-design/       screens, design system, prototype
docs/03-planning/     technical spec, tasks, readiness report
docs/04-implementation/ implementation notes
docs/05-testing/      test cases, test report, bugs
docs/06-release/      release notes, run guide
docs/adr/             technical decisions (ADR-NNNN)
docs/decisions.md     business decisions (DEC-xx)
docs/future-enhancements.md  ideas the BO kept out of scope (CR-xx), not planned or built
docs/methodology.md   how we work: lifecycle, statuses, change management, skills
scripts/              helper scripts (e.g. measure-session.cjs: time and tokens from the session transcript)
.claude/skills/       our phase skills (reused UI/QA skills are local-only, see docs/methodology.md §2.2)
```
