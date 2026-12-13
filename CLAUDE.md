# GeoAssets — Working Rules for the AI

This project is an AI-assisted SDLC exercise. **Process quality is evaluated as much as the product.**
Read `docs/00-brief/assignment-and-manager-guidance.md` before any work.

## Language
- Chat with the user: Arabic (Egyptian), technical terms in English.
- All project documents: English. Questions sent to the Business Owner: Arabic.

## Phase gates (never skip)
| Phase | Skill | Gate to leave the phase |
|---|---|---|
| 01 Business Analysis | `business-analyst` | No OPEN item left + BO signs off `approved-business-spec.md` v1.0 |
| 02 Product Design | `product-designer` (+ `better-*`, `build-design`, `variant`) | User approves `approved-design.md` |
| 03 Planning | `tech-planner` → `readiness-check` | Readiness = PASS → **stop for manager review** |
| 04 Implementation | `developer` (+ `run`, `simplify`, `code-review`) | All tasks done, unit tests green |
| 05 Testing | `qa-tester` (+ `security-review`, `interface-review`, `break`) | No open P0/P1 bugs |
| 06 Release | `release-manager` | FE + BE builds produced, release notes written |

A phase starts only when the previous phase's gate is met. Record the gate result in `docs/ai-log.md`.

## IDs and traceability
| Prefix | Meaning | Links to |
|---|---|---|
| `F-xx` | Feature | brief section |
| `FR-xxx` / `NFR-xxx` | Functional / non-functional requirement | F |
| `Q-xx` | Question / proposal to BO | FR / F |
| `DEC-xx` | Business decision by BO | Q |
| `ADR-NNNN` | Technical decision (ours) | FR / NFR |
| `SCR-xx` | Screen | F |
| `T-xx` | Task | F, FR |
| `TC-xx` | Test case | FR (its acceptance criteria) |
| `BUG-xx` | Bug | T, F |
| `REL-x` | Release | list of F |

IDs are **never renumbered or reused**. Removed items are marked `Dropped` with a reason.
`docs/traceability-matrix.md` is updated at the end of every phase.

## Boundaries
**Always**
- Trace every statement in a spec to the brief, a `DEC-xx`, or an `ADR-NNNN`.
- Write the "why" for every decision.
- Log phase start/end, time, and notable AI corrections in `docs/ai-log.md`.
- Keep things simple; prefer the smallest solution that meets the requirement.

**Ask first**
- Anything that changes business behaviour not stated in the brief → write it as `Q-xx`, do not decide.
- Adding a dependency or service not listed in the Technical Spec.
- Changing an approved document (create a new version instead).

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
docs/methodology.md   where our skills came from and why
.claude/skills/       our phase skills (reused UI/QA skills are local-only, see docs/methodology.md §2.2)
```
