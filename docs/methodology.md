# Methodology — How this project is run and how the AI is directed

> One document for the *how*. Rules for the AI are in `CLAUDE.md`; phase procedures are in `.claude/skills/`;
> status lives in `docs/traceability-matrix.md`. Answers BO Review-1 points 2–6 (point 7 is explained in person).

## 1. Principles
1. **Process and product both count.** Every phase ends with an approved artifact and a recorded gate.
2. **No assumptions.** Unknown business facts → `Q-x` to the BO; ambiguous answers → `C-x` to confirm.
3. **Consultant mindset.** Questions come with options, pros/cons, cost and a recommendation.
4. **Trace by ID, manage by status.** The matrix is not only links — it is where progress is read.
5. **Smallest mechanism that works.** No new document, tool or skill unless an existing one cannot do the job (§7).

## 2. The chain and where each link lives

| Link | ID | Lives in | Created in |
|---|---|---|---|
| Business requirement | brief statement, `DEC-xx` | `00-brief/`, `decisions.md` | 01 |
| Feature | `F-xx` | spec §6 | 01 |
| Business rule | `BR-xx` | spec §5 (one row, all features/FRs it affects) | 01 |
| Requirement + acceptance criteria | `FR-xxx` + `ACn` | spec §6 (`Rules:` line links BRs) | 01 |
| Design | `SCR-xx` | `02-design/screens.md` | 02 |
| Technical decision | `ADR-NNNN` | `adr/` | 03 |
| Task | `T-xx` | `03-planning/tasks.md` (F, FR, AC, BR) | 03 |
| Implementation | commit `T-xx: …` | git history | 04 |
| Test case → result | `TC-xxx` → PASS / FAIL / BLOCKED / NOT RUN | `05-testing/` | 05 |
| Bug → fix → retest | GitHub Issue `#n` → commit `Fixes #n` → TC re-run | GitHub + matrix | 05 |
| Release | `REL-n` = git tag `vX.Y.Z` | `06-release/` | 06 |

`traceability-matrix.md` joins them: **A** feature tracker (status, progress), **B** FR chain, **C** NFRs, **D** CRs.

## 3. Features, rules and completion

### 3.1 Linking and shared rules
- A feature owns its FRs. Each FR lists the BRs it must respect; each BR lists every feature/FR it affects.
- A rule that affects several features (e.g. BR-12 archived assets: assets, map, dashboard) is written **once**;
  a change to it is found from that one row (§5).
- Coverage is checked both ways: every brief statement → FR (spec §9), every BR → AC (spec §8).
- A large feature is not split into artificial sub-features: it is delivered through several vertical-slice tasks;
  its progress is the progress of those tasks.

### 3.2 Feature statuses and Definition of Done
`Specified` → `Designed` → `Planned` → `In progress` → `In test` → `Done` → (`Reopened` → `In progress` …)

A feature is **Done** when:
1. all its MUST FRs have their tasks `Done`;
2. every mandatory TC of those FRs is `PASS` on the current build (with evidence);
3. every BR it uses is covered by a passing TC;
4. no open P0/P1 issue is linked to it.
Optional (COULD) FRs never block Done; they are reported separately.

### 3.3 Task statuses and Definition of Done
`To do` → `In progress` → `In review` → `Done` (or `Blocked` with reason).
A task is **Done** when its AC-derived tests pass, the full suite is green, the commit references `T-xx`, and the
matrix is updated. A task reopened by a bug goes back to `In progress`.

### 3.4 Failed, blocked or not-run tests; reopening
- `FAIL` → GitHub Issue (label `bug`, severity, F/T/TC) → fix with a reproducing test → commit `Fixes #n` →
  TC re-run → `PASS` with new evidence.
- `BLOCKED` / `NOT RUN` on a mandatory TC keeps the feature out of `Done` and fails the QA gate unless the BO
  approves a recorded waiver.
- A bug found on a `Done` feature sets it to `Reopened`; it returns to `Done` only after fix + retest of the failed
  TC **and** the other TCs of the touched FRs (regression).

### 3.5 Progress
Two numbers per feature and in total: **Progress** = tasks done ÷ tasks; **Verified** = mandatory TCs passed ÷
mandatory TCs. A feature at 100 % progress but 70 % verified is not done — this is the number reported to the BO.

## 4. GitHub and release readiness (simplest setup chosen)
**Why this setup:** markdown in the repo stays the single source for status (reviewable, versioned, no extra tool);
GitHub Issues are used **only for bugs**, because closing by commit (`Fixes #n`), reopening and history come for
free. Issues for every task or a Projects board were rejected: two sources of truth to keep in sync for ~40 tasks.

| Convention | Example |
|---|---|
| Task commit | `T-07: archive asset hides it from map (F-02, FR-012)` |
| Bug issue | `BUG: archived asset still counted on dashboard` — body: severity, F-05, T-21, TC-041 |
| Bug fix commit | `Fix archived count — Fixes #12 (T-21)` |
| Change request commit | `CR-01: …` |
| Release | tag `v1.0.0` = `REL-1`, release notes list F and closed issues |

**Release readiness** = the QA gate (all mandatory TCs PASS, none NOT RUN/BLOCKED without waiver, no open P0/P1,
NFRs measured) + every Core feature `Done` + needs-study items resolved + clean repo + run guide verified
(`release-manager` skill).

## 5. Change management after sign-off

| Step | What happens |
|---|---|
| 1. Request | New `CR-xx` row in the matrix (§D) with the requested change and its source (BO, finding in a later phase). |
| 2. Impact | From the matrix: the FR/BR touched → their SCR, ADR, T, TC, issues, REL. A shared BR shows every affected feature at once. |
| 3. Classify | **Business change** (behaviour, rule, scope) → BO decision needed. **Clarification / technical** (no behaviour change) → our ADR, BO informed. |
| 4. Decide | BO answers → `DEC-xx` (source `CR-xx`). Rejected → recorded, may become FE. |
| 5. Update | Spec new version + change-log row; affected screens, tasks and TCs updated; tasks back to `To do`, TCs back to `NOT RUN`; feature status back to the earliest affected stage. Old content stays in git history and the change log. |
| 6. Re-approve | Spec re-signed when a Core FR, BR or NFR changed. Design / tech spec re-approved only if the change altered them. Pure clarification: no re-approval. |

Nothing is deleted: decisions keep their IDs, dropped items keep `Dropped` + reason.

## 6. Skills: choice, testing, reuse

### 6.1 Inventory
| Skill | Phase | Built from (read, not installed) | Taken | Dropped (why) |
|---|---|---|---|---|
| `business-analyst` | 01 | BMAD `bmad-product-brief`, `bmad-prd` | Section-by-section discovery; FR format; MoSCoW; Given/When/Then; IDs never renumbered; our additions: BR table, gap checklist, BO questionnaire, rounds, sign-off | Market analysis, business metrics, Epics/Stories (deferred by manager), helper scripts (unreviewed code), fixed AC count (removed after Review-1) |
| `product-designer` | 02 | own | Screen per user-facing FR; states; a11y basics | Mandatory screen for back-end FRs (removed after Review-1) |
| `tech-planner` | 03 | Addy Osmani `spec-driven-development`, `planning-and-task-breakdown`; BMAD `architecture`; dotts-h `recording-decisions` | Spec with Boundaries; ADR with options + cost, immutable; task sizing, vertical slices; coverage | Capability maps, delta specs; any default architecture (removed after Review-1) |
| `readiness-check` | 03 gate | BMAD `readiness-check` | PASS / CONCERNS / FAIL on "no orphans" | Numeric scoring thresholds |
| `developer` | 04 | Addy Osmani `test-driven-development`, `incremental-implementation` | TDD, Prove-It for bugs, commit conventions | Autonomous multi-task mode (keeps human checkpoints) |
| `qa-tester` | 05 | Spec-driven AC→TC idea; dotts-h `exploring-quality` | TC per AC; mandatory/optional; 4 result values; issues for bugs; full exit gate | Mutation testing, flake hunting; "no P0/P1" as the only gate (fixed after Review-1) |
| `release-manager` | 06 | Addy Osmani `shipping-and-launch` | Readiness checklist, release notes by feature | Feature flags, canary, error budgets; default-password and FE+BE assumptions (removed after Review-1) |

### 6.2 How sources were checked and chosen
1. **Read the actual SKILL.md files**, not marketplace descriptions (BMAD: 4 SKILL.md files; Addy Osmani: 4 skills +
   1 agent persona; dotts-h: SKILL.md, ADR template and one script). One listing was paywalled and was not used.
2. Each idea was kept only if it passed four questions: Does it serve a phase the manager asked for? Does it make
   an output checkable (IDs, AC, gates)? Is it small enough for a one-week project? Does it avoid running code we
   have not reviewed? Example: BMAD's AC format passed; its market research and Epics failed question 1/3.
3. Nothing was installed. Third-party scripts were never run (some auto-install or run `npx`).

### 6.3 How a skill is tested
| Method | When | Evidence |
|---|---|---|
| **Use + fix**: every defect found while using a skill becomes a rule in it | continuous | `ai-log.md` rows (e.g. FR renumbering → ID-diff rule) |
| **Blind run**: a separate agent that has not seen our work runs the skill on the brief; outputs compared with ours | after a big change | see 6.4 |
| **Mechanical checks**: scripts for what can be checked (BR→AC references exist, FR ID set unchanged, HTML Q IDs = md) | each spec version | command output in the session |
| **Gate review by the BO** | each phase | review files in `bo-answers/` |

### 6.4 Blind run of `business-analyst` (2026-12-13, version before Review-1 fixes)
| Measure | Blind run | Our run (v0.1) |
|---|---|---|
| Time | ~4 min, 9 tool calls | ~1 h with discussion |
| Tokens | ~71 k (agent total) | not isolated |
| Output | 8 F, 28 FR, 7 NFR, 19 Q | 7 F, 24 FR, 7 NFR, 19 Q |
| Common gaps found | ~14 topics (accounts, viewer dashboard, location, mandatory fields, number, nearby, search, image, data language, delete, category delete, date, audit, calendar/KSA) | same |
| Found only by blind run | **performance targets, concurrent users** | — |
| Found only by us | field list final, import/export, default language, offline, hosting/maps, status history | — |

Findings → skill changes: the fixed 3–5 AC rule forced padding and UI details (same as BO Review-1) → replaced by
coverage rule; AC for OPEN items undefined → defined; NFR without number undefined → `OPEN (Q-x)`; Q numbering vs.
ordering clash → number after ordering; proposal table missing separator → fixed; **a fixed gap checklist** added
so performance/volume/browser/accessibility questions no longer depend on the run (the BO's Review-1 items would
have been asked in round 1).
**Measuring later:** each blind run records time, tool calls and tokens from the agent report; quality = number of
BO review findings per phase and number of gaps the run missed vs. the union of runs.

### 6.5 Reusable vs. project-specific
| Reusable in any project | GeoAssets-only |
|---|---|
| All 7 skill procedures, gates and checklists; ID scheme; Q/Proposal format; HTML questionnaire template; BR table; scope classes; change process; GitHub conventions; blind-run test | Brief, decisions, BR/FR content; paths marked **[project]** in skills; Arabic as BO language; KSA-specific rules |

### 6.6 The 12 local UI/QA helper skills
`better-*` (accessibility, colors, interface, layout, typography, ui, writing), `break`, `build-design`,
`interface-review`, `state-machine`, `variant` — taken from earlier private projects; **origin and licence not
confirmed**, so they are **not published** (`.gitignore`).
- **Internal review:** can be shown on the developer's machine or shared privately if the owner's terms allow; they
  are not part of the deliverable.
- **Without them** the method still runs: they are *optional helpers* in Phases 02 and 05. The required checks are
  inside our own skills (`product-designer` checklist incl. NFR-013 basics; `qa-tester` gate) and the built-in
  `security-review`, `code-review`, `dataviz`.

## 7. Keeping the process lean
- **A new document only if no existing one can hold it.** Review-1 answers went into the spec, this file, the matrix
  and the skills — no new documents except the review record itself.
- **A new skill only for a new phase or a repeated task.** Fixes go into the existing skill.
- **A rule enters a skill only after a real defect** (logged in `ai-log.md`) — not "just in case".
- **Rules that produce filler are removed** (fixed AC counts, mandatory screens for back-end FRs).
- **Small follow-ups ride with the next message** (e.g. Q-30/Q-31 inside the sign-off request) instead of a new round.
