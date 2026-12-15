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
| Bug → fix → retest → close | GitHub Issue `#n` → commit `Refs #n` → TC + regression re-run → QA closes | GitHub + matrix | 05 |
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

### 3.2 One verification rule for everything
Only `PASS` (with evidence, on the current build) counts. `FAIL`, `BLOCKED` and `NOT RUN` all mean **not verified**.
The same rule is used by the FR, the feature, the QA gate (G5) and release readiness — there is no other path:
- **FR complete** = its tasks `Done` **and** every mandatory TC of its AC is `PASS`.
- **Feature Done** = every MUST FR of the feature complete, every BR it uses covered by a passing TC, no open P0/P1
  bug linked to it. Optional (COULD) FRs never block it.
- **No waivers.** A mandatory test that cannot be run is not treated as passed. If a MUST FR cannot be verified in
  time, the only way out is a **BO de-scope decision** (`DEC-xx` via `CR-xx`, §5): the FR leaves this release, is
  listed in the release notes as not delivered, and stays open for the next one. Without that decision the feature
  is not Done and G5 fails.

### 3.2a Feature statuses
`Specified` → `Designed` → `Planned` → `In progress` → `In test` → `Done` → (`Reopened` → `In progress` …)

### 3.3 Task statuses and Definition of Done
`To do` → `In progress` → `In review` → `Done` (or `Blocked` with reason).
A task is **Done** when its AC-derived tests pass, the full suite is green, the commit references `T-xx`, and the
matrix is updated. A task reopened by a bug goes back to `In progress`.

### 3.4 Failed, blocked or not-run tests; bugs; reopening
- `FAIL` → GitHub Issue (label `bug`, severity, F / T / TC in the body).
- **Bug states:** `Open` → `Fixed – awaiting retest` (label `fixed`) → `Closed`; or back to `Open`.
  - The fix commit uses `Refs #n` — **never** a closing keyword (`Fixes`, `Closes`), so a commit or merge cannot
    close the bug.
  - QA re-runs the failed TC **and** the other mandatory TCs of the touched FRs (regression). Only when all pass
    does QA close the issue, with a comment linking the evidence. Any failure → label removed, issue stays open.
- `BLOCKED` / `NOT RUN` on a mandatory TC: the FR is not complete (§3.2); the blocking reason is fixed or the BO
  decides on scope.
- A bug on a `Done` feature sets it to `Reopened`; it returns to `Done` only after the issue is closed as above.

### 3.4a "All PASS" is not "usable" (lesson of BUG-03 and BUG-04, 2026-12-15)
After G5 and the release candidate were all `PASS`, the project owner found two defects in the first minutes of using the app: map buttons drawn over the KPI tiles (BUG-03) and the layers / basemap pop-ups opening outside the screen in Arabic (BUG-04, P1). A TC is only as good as what it asserts, and the tests asserted that a control **exists** and is `visible`, which is also true off-screen or under another element. Rules that follow (the `qa-tester` skill carries the checklist):
- Acceptance criteria are not enough for the UI. Add geometric checks: every pop-up, drawer and dialog lies inside the viewport once open; no control is covered by or overlaps another; each is used with a real click. Run them for every role, both languages (the default first) and desktop / tablet / phone.
- Mocked tiles and stubbed network hide real-world defects; before a release run a real-browser walk (`scripts/qa-journey.cjs`) per role and look at its screenshots.
- A new test of this kind is trusted only after the defect is re-introduced on purpose and the test fails.
- A defect found by the owner after a green run is a QA miss: it is recorded as such in `bugs.md` and `ai-log.md`, and the whole matrix is re-run.

### 3.5 Progress
Two numbers per feature and in total: **Progress** = tasks done ÷ tasks; **Verified** = mandatory TCs passed ÷
mandatory TCs. A feature at 100 % progress but 70 % verified is not done — this is the number reported to the BO.

## 4. GitHub and release readiness (simplest setup chosen)
**Why this setup:** markdown in the repo stays the single source for status (reviewable, versioned, no extra tool);
GitHub Issues are used **only for bugs**, because linking commits (`Refs #n`), labels, reopening and history come
for free; closing stays a QA action after retest. Issues for every task or a Projects board were rejected: two sources of truth to keep in sync for ~40 tasks.

| Convention | Example |
|---|---|
| Task commit | `T-07: archive asset hides it from map (F-02, FR-012)` |
| Bug issue | `BUG: archived asset still counted on dashboard` — body: severity, F-05, T-21, TC-041 |
| Bug fix commit | `Fix archived count — Refs #12 (T-21)` (no closing keyword: QA closes after retest) |
| Change request commit | `CR-01: …` |
| Release | tag `v1.0.0` = `REL-1`, release notes list F and closed issues |

**Release readiness** = the QA gate (every mandatory TC of every in-scope MUST FR `PASS`, no open P0/P1, NFRs
measured; anything not verified is either fixed or formally de-scoped by the BO — §3.2) + every Core feature `Done` + needs-study items resolved + clean repo + run guide verified
(`release-manager` skill).

**Proving the mechanism works** (BO condition for accepting Markdown + Issues): at G4 and G5 a check confirms
(1) every `FAIL` TC has an issue, (2) every closed issue has a passing retest linked, (3) every task and bug
in git history carries a `T-xx` / `#n` reference, (4) matrix counts equal the files they summarise. Any mismatch is
a process defect logged in `ai-log.md`.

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
| `geo-ui-house-style` | 02 | Team's earlier GIS products and their private screen spec (read, re-written in our words; spec not published) | Canvas map page, free-area padding, floating components, filter accordion, map tools, tokens / type / radius / shadows, responsive rules, acceptance checklist | Chart-on-map feature and analytics / operational rows (not in scope); hidden map credit (licences); "rule zero" added: style never changes the business |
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

### 6.4a Re-run after the fixes (2026-12-13, BO Review-2 point 3)
Same prompt, same inputs, new blind agent, skill version after Review-1 fixes.

| Measure | Run 1 (before fixes) | Run 2 (after fixes) |
|---|---|---|
| Time / tool calls / tokens | ~4 min / 9 / ~71 k | ~5.6 min / 8 / ~80 k (more output: business rules) |
| Features / BR / FR / NFR / Q | 8 / – / 28 / 7 / 19 | 7 / 12 / 21 / 8 / 19 (12 block Design) |
| AC per FR | fixed 3–5 (padding reported) | min 1, max 5, avg 2.2 — **no padding** |

| Problem found in run 1 | Run 2 |
|---|---|
| Fixed AC count forced filler and UI details | **Gone** (AC count follows need) |
| No way to write AC for OPEN items | **Gone** |
| NFR without a number undefined | **Gone** (NFRs left OPEN) |
| Q numbering vs. ordering clash | **Gone** |
| Proposal table without separator row | **Gone** |
| No "blocks Design" format | **Gone** |
| Performance / concurrency asked only by luck | **Gone** — gap checklist produced browsers/offline, growth/concurrency, performance, accessibility, data protection, date/time zone, field limits **and concurrent Admin edits** (which our own run found only in round 2) |
| "One decision per Q" vs. short pack | **Partly** — still 19 Qs; rule now allows merging non-blocking NFR gaps |

New, smaller unclear points from run 2 (partly-OPEN rules, numbers in proposals, COULD exception in the checklist,
how to cite brief statements, where gap results go, explicit role limits, merging NFR Qs) were each fixed with one
sentence in the existing steps — no new step, no new rule set.


### 6.4b Checking `geo-ui-house-style` (DEC-47)
| Measure | How | Now |
|---|---|---|
| Quality | Skill §7 checklist turned into browser checks (`docs/02-design/prototype/review-check.js`); review rounds until accepted | 11 house-style checks PASS; 0 rejections after the house style vs. 2 before |
| Time | Transcript timestamps per iteration (`scripts/measure-session.cjs`) | ai-log "Phase 02 — measured" |
| Tokens | Same transcript: output, new input, cache read | same table |
| Controlled test | Blind A/B: two fresh agents, same spec + screen brief, with / without the skill; blind reviewer picks; compare checklist score, time, tokens | **Not run yet** — proposed; the single-project numbers are not proof (later iterations also learned from earlier ones) |

The skill holds no project data: the project supplies its approved indicators, filters, item actions and basemap
licences (skill §0), so the same file can be copied to another map product.

### 6.5 Reusable vs. project-specific
| Reusable in any project | GeoAssets-only |
|---|---|
| All 7 skill procedures, gates and checklists; ID scheme; Q/Proposal format; HTML questionnaire template; BR table; scope classes; change process; GitHub conventions; blind-run test | Brief, decisions, BR/FR content; paths marked **[project]** in skills; Arabic as BO language; KSA-specific rules |

### 6.6 Running without the 12 local helper skills
`better-*` (accessibility, colors, interface, layout, typography, ui, writing), `break`, `build-design`,
`interface-review`, `state-machine`, `variant` come from earlier private projects; **origin and licence are not
confirmed**, so they are not published, not copied into deliverables and not required.

| What a helper would add | Where the method gets it without the helper |
|---|---|
| RTL / responsive layout review | `product-designer` checklist (RTL + LTR, mobile + desktop per screen) |
| Color palette and contrast | `product-designer` + NFR-013 (WCAG AA contrast) |
| Accessibility review | NFR-013 basics in `product-designer` and `qa-tester` (keyboard, focus, labels, errors, not color alone) |
| AR / EN interface copy | `product-designer` (message for every BR violation) + BO review of the prototype |
| Screen variants and states | `product-designer` steps 3 and 5 (all states; 2 options when real alternatives exist) |
| UI regression / stress review | `qa-tester` boundary, negative and browser tests + built-in `code-review` |

Built-in Claude Code skills (`security-review`, `code-review`, `simplify`, `run`, `dataviz`) ship with the tool and
need no redistribution. **Rule for any external material:** used only if its licence allows it; published only if
we own it or the licence permits redistribution; otherwise referenced by name only.

### 6.7 Measuring the value of skills, automation and reviews (DEC-52 item 9)
Source: `scripts/measure-session.cjs` on the session transcript. It reports wall time, AI time and tokens per request.
**Single-project data; not a controlled test.**

| Item | Measured cost | Measured value | Reuse |
|---|---|---|---|
| `geo-ui-house-style` (Phase 02) | v0.3 + v0.4: 51 min AI | The two iterations before it (v0.1, v0.2) were rejected and cost 162k output tokens. After it existed, every iteration was accepted | Any map product of the team |
| Independent design check (agent) | ~164k tokens | Found 12 real defects (5 fixed in the prototype, 7 became tasks), and 1 gap (FR-032 AC2) | Any project with a prototype + AC |
| Coverage script (readiness checks 6, 10–12) | < 1 min per run | Found 2 gaps in v0.1 (FR-003 AC1, NFR-005). Proved 119 / 119 AC and 14 / 14 patterns in v0.2 | Any project with these ID conventions |
| `readiness-check` v1 | — | Gave **PASS**, but the manager still found that the *how* of the tasks was missing (G3 review 1) → checks 10–12 added. Lesson: a check only finds what it is told to look for | Improved skill |
| `measure-session.cjs` | Written once | Replaced estimates that were ~4× too high with measured times. It is the basis of the v0.2 estimates | Any Claude Code project |

**How it continues:**
- One `ai-log.md` row per gate, with the same columns.
- The estimate checkpoint after M0 + M1 compares measured and estimated time per task (tasks.md §Estimates).

### 6.8 Re-read context and its effect on cost (DEC-52 item 9)
Every AI call re-sends the whole conversation so far. The repeated part is billed as **cache read**: it is cheaper than new input, but it is paid on **every** call.

**Measured on this project's main session, 2026-12-12 → 2026-12-14** (480 AI calls):

| Token type | Tokens | Price ratio vs new input (Opus 5.5) | Cost equivalent ($ at list price) | Share |
|---|---|---|---|---|
| Cache read (re-read context) | 181.4 M | 0.05× | ≈ 36 | **≈ 57%** |
| New input | 2.56 M | 1× (1.25× if written to cache) | ≈ 10–13 | ≈ 17–20% |
| Output | 0.81 M | 5× | ≈ 16 | ≈ 25% |

Price ratios are from Anthropic's model price table for Claude Opus 5.5 as of 2026-11-03: input $4, output $20 and cache read $0.20 per million tokens.
The dollar values are **list-price equivalents for comparison only**. The project runs on a subscription.

**Reading it:**
- On average each call re-reads about **380k tokens** of context. That is more than 200 times the output of a typical call.
- So the **length of a session** costs more than the documents it writes.
- Long phases in one session (Phase 02 + 03 + this review) let the context grow to hundreds of thousands of tokens, and every small step then pays for all of it.

**Rules adopted (smallest changes, no new tools):**
- **One session per milestone in Phase 04** (M0, M1, …).
  - The next session starts from the repository plus a short hand-off note in `docs/04-implementation/` (state, next task, open issues), not from the old conversation.
- **Reading-heavy work goes to a sub-agent**, for example research, a design check, or reading large files. Only its conclusion enters the main context.
  - In this project, the design check and the licence research cost 82k and 164k tokens in their agents, and their file dumps never entered the main context.
- **No re-reading of large files** that are already in context; read only the needed line ranges.

**Effect check:**
- Re-measure cache read per call after M1. The expectation is a clear drop from ~380k.
- Logged in `ai-log.md`.

## 7. Keeping the process lean
- **A new document only if no existing one can hold it.** Review-1 answers went into the spec, this file, the matrix
  and the skills — no new documents except the review record itself.
- **A new skill only for a new phase or a repeated task.** Fixes go into the existing skill.
- **A rule enters a skill only after a real defect** (logged in `ai-log.md`) — not "just in case".
- **Rules that produce filler are removed** (fixed AC counts, mandatory screens for back-end FRs). A **preventive**
  rule is not removed just because one run found nothing: its value is judged on the risk it covers, the evidence
  and its cost (BO, G1 approval).
- **Small follow-ups ride with the next message** (e.g. Q-30/Q-31 inside the sign-off request) instead of a new round.
- **Skill retro at every gate** (one `ai-log.md` row): which rule caught a real problem, which produced filler,
  time and tokens where measured. Filler-producing rules are removed; a new rule needs a logged defect or a clear risk. Phase skills are re-read before first use.
