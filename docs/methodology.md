# Methodology — How the AI is directed in this project

## 1. Principles
1. **Process first, product second, both required.** Every phase leaves a written, approved artifact.
2. **No assumptions.** Unknown business facts become `Q-xx` for the Business Owner, never silent defaults.
3. **Consultant mindset.** Questions come with options, pros/cons and a recommendation.
4. **Traceability by ID.** F → FR → SCR → T → TC → BUG → REL (see `CLAUDE.md`).
5. **Simplicity.** Take only the parts of external methods that this project needs.

## 2. Skills inventory

### 2.1 Our own phase skills (written for this project)
| Skill | Phase | Built from (read, not installed) | Taken | Dropped (why) |
|---|---|---|---|---|
| `business-analyst` | 01 | BMAD `bmad-product-brief`, `bmad-prd` | Section-by-section discovery; interactive HTML questionnaire for the BO (our addition, template in `templates/`); `FR-001: MUST —` format; MoSCoW; 3–5 Given/When/Then AC per FR; measurable NFRs; IDs never renumbered; assumptions kept separate | Market/competition, SMART business metrics, Epics/Stories (manager deferred governance), helper scripts (unreviewed code) |
| `product-designer` | 02 | Existing `better-*` skills from our earlier projects | Screen spec per Feature, RTL/LTR, states | — |
| `tech-planner` | 03 | Addy Osmani `spec-driven-development`, `planning-and-task-breakdown`; BMAD `bmad-architecture`; dotts-h `recording-decisions` | Spec template incl. Boundaries; coverage matrix (no orphan FR); ADR MADR-lite, immutable + supersede; task format with sizing, split rule, vertical slices | Capability map, delta specs (overkill for one release) |
| `readiness-check` | 03 gate | BMAD `bmad-readiness-check` | PASS / CONCERNS / FAIL verdict on coverage | Numeric scoring thresholds (replaced by a simple "no orphans" rule) |
| `developer` | 04 | Addy Osmani `test-driven-development`, `incremental-implementation` | Red-green-refactor; Prove-It test per bug; pyramid ~80/15/5; mock only at boundaries | Autonomous `/build auto` (we keep human checkpoints) |
| `qa-tester` | 05 | Spec-driven AC→test mapping; dotts-h `exploring-quality`; our `building_fix` coverage matrix | TC from Given/When/Then; PASS/FAIL/BLOCKED/NOT TESTED with evidence; bug fields severity/impact/repro/recommendation | Mutation testing, flake hunting |
| `release-manager` | 06 | Addy Osmani `shipping-and-launch` | Pre-release checklist (quality, security, performance, a11y, docs); release notes by Feature | Feature flags, canary, error budgets (no production ops in scope) |

### 2.2 Reused skills from our earlier projects (`mosque_manage`, `building_fix`)
| Skill | Used in | Purpose here |
|---|---|---|
| `build-design`, `better-layout`, `better-colors`, `better-typography`, `better-ui`, `better-writing`, `better-accessibility`, `variant`, `state-machine` | 02 | RTL/LTR layout, status colors on map, AR/EN copy, a11y, screen variants and states |
| `interface-review`, `better-interface`, `break` | 05 | UI regression review and stress testing |

Not reused: `afk`, `upskill`, `explain-interface`, `better-motion` — not needed for this scope.

> **Not published in this repository.** These 12 skills are used locally from `.claude/skills/` but are
> excluded by `.gitignore`: they came from earlier private projects and carry no license, so redistributing them
> in a public repo is not safe. They are listed here as references; every output they help produce *is* committed.

### 2.3 Built-in Claude Code skills
| Skill | Used in | Purpose |
|---|---|---|
| `deep-research` | 01 / 03 | Back proposals with evidence (e.g. duplicate-detection practice, KSA PDPL) |
| `dataviz` | 02 | Dashboard charts |
| `run`, `simplify`, `code-review` | 04 | Run the app, keep code simple, find bugs |
| `security-review` | 05 | Brief requires data protection + permissions |
| `skill-creator` | all | Write and refine our own skills |

### 2.4 Templates reused from our earlier projects (structure only, no content)
`building_fix`: decisions log, coverage matrix, acceptance tests, GIS decision note, manager review.
`mosque_manage`: test report, known limitations, README.
Any decision taken in those projects (e.g. map library) is treated here as a **proposal**, never as a given.

## 3. Sources
- BMAD skills — https://github.com/aj-geddes/claude-code-bmad-skills
- Addy Osmani agent-skills — https://github.com/addyosmani/agent-skills
- dotts-h claude-skills — https://github.com/dotts-h/claude-skills
- Spec-Driven Workflow (alirezarezvani) — listing page was paywalled (HTTP 402); idea covered by BMAD AC format.

Third-party skills were **read, not installed**; none of their scripts were executed.
