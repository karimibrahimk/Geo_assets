# AI Work Log

Feeds the final report (time, challenges, results). One row per working session or gate.

| Date | Phase | Activity | Time | AI used for | Human correction / note |
|---|---|---|---|---|---|
| 2026-12-13 | 00 Setup | Understood assignment + 5 voice notes; summarized manager expectations | ~0.5h | Summarizing, clarifying the process | Manager wants process + understanding, not just product |
| 2026-12-13 | 00 Setup | Researched public skill sets (BMAD, Addy Osmani, dotts-h); reviewed own earlier skills/docs | ~0.5h | Web research, reading SKILL.md files | Decided to read-not-install third-party skills (security, ownership of methodology) |
| 2026-12-13 | 00 Setup | Repo init, CLAUDE.md, methodology, 7 own phase skills + 12 reused skills | ~0.5h | Drafting skills/templates | — |
| 2026-12-13 | 01 BA | analysis.md, features.md (7 F, 24 FR, 7 NFR), questions-for-bo.md (19 Q) | ~1h | Brief slicing, gap finding, option pros/cons | Kept every gap as Q-xx — no assumed values |
| 2026-12-13 | 01 BA | Interactive BO questionnaire (HTML, autosave, export to .md) | ~0.3h | Building form from questions-for-bo.md | Chose standalone HTML over online page: works for BO without any account |
| 2026-12-13 | 01 BA | Added Step 5b (HTML questionnaire) + reusable template to `business-analyst` skill | ~0.2h | Turning a one-off artifact into a repeatable skill step | Improvement found while using the skill: the step was missing
| 2026-12-13 | 01 BA | Round-1 answers received (19). Recorded DEC-01…DEC-19, 12 future enhancements, spec v1.0-RC1 (7 F, 36 FR, 11 NFR), round-2 questions (8) + HTML from the skill template | ~1.5h | Skill `business-analyst` run explicitly (Steps 6–7); turning answers into FR/AC; finding gaps created by the answers | BO changed 4 of our recommendations (image, location methods, status history, audit trail) — all smaller scope. Caught our own FR renumbering mistake and restored original IDs; added the ID-diff rule + Step 8 sign-off to the skill |
| 2026-12-13 | 01 BA | Self-review of spec before sending round 2: added Q-28 (concurrent Admin edits), Q-29 (deactivate category), session-end sub-question in Q-22 | ~0.3h | Reviewing DECs for side-effects | Found and removed our own assumption in FR-006 ("open session stops") — now asked, not assumed |
| 2026-12-13 | 01 BA | Round-2 answers (10). DEC-20…DEC-29, FE-13…FE-15, spec v1.0 with 4 scope classes (Core / Optional / Needs study / Future), 2 interpretations to confirm (C-1, C-2), sign-off request | ~1h | Skill run (Steps 6–8); FR-ID diff vs RC1 (no meaning changed) | BO praised impact analysis of earlier decisions. BO moved concurrency to "needs engineering study" — will be an ADR in Phase 03. Ambiguities sent as confirmations, not a 3rd round |
| 2026-12-13 | 01 BA | BO Review-1 received (G1 not approved): business gaps + methodology questions | — | — | Missed in our analysis: field limits, performance, browsers, accessibility, growth — a blind run later showed a fixed gap checklist would have caught them |
| 2026-12-13 | 01 BA | Spec v1.1: DEC-30…40, 18 Business Rules with feature/FR mapping, BR→AC coverage (script-checked), edge-case AC, NFR-013/014; Q-30/Q-31 inside sign-off request | ~1.5h | Turning review into rules; mechanical checks (BR refs exist, FR IDs unchanged) | No new documents created — answers placed in existing files |
| 2026-12-13 | Method | Blind run of business-analyst skill (separate agent, no access to our outputs) | ~4 min, ~71k tokens | Skill evaluation | Confirmed BO finding (AC padding) + 6 more skill defects; skill rewritten; results in methodology §6.4 |
| 2026-12-13 | Method | All 7 skills reviewed: removed fixed AC count, screen-per-FR, P0/P1-only QA gate, default architecture/build/password assumptions; methodology §2–7 (chain, statuses, DoD, GitHub, change mgmt, skills, lean rules) | ~1h | Rewriting skills against Review-1 | release-manager had a rule contradicting DEC-21 (forced admin password change) — removed |
| 2026-12-13 | 01 BA | BO Review-2: Q-30, Q-31 approved; 5 methodology points. Spec v1.2 (DEC-41/42, BR-19, NFR-015), no open items (script-checked) | ~0.7h | Applying decisions; consistency script | — |
| 2026-12-13 | Method | Bug closing only after retest (`Refs #n`, QA closes); one verification rule for FR / feature / G5 / release, waivers removed; helper-skill replacement table; skill retro per gate | ~0.5h | Aligning methodology, CLAUDE.md and 3 skills | Removing "waiver" wording from 4 files found by grep, not by memory |
| 2026-12-13 | Method | Blind re-run of business-analyst after fixes | ~5.6 min, ~80k tokens | Skill evaluation | All 6 run-1 defects gone, 1 partly; gap checklist now finds performance, browsers, growth, accessibility and concurrent edits; 7 small clarifications added as single sentences |
| 2026-12-13 | 01 BA | **G1 approved.** Skill retro: kept — gap checklist, ID diff, BR→AC script, interpretations to confirm (each caught a real issue); changed — fixed AC count, screen-per-FR (produced filler); BO rule added: a preventive rule is not removed after one quiet run, value judged on risk, evidence and cost | — | Gate retro | Phase 01 totals: 42 DECs, 19 BRs, 36 MUST FRs, 15 NFRs, 15 FEs; 2 question rounds, 2 BO reviews |
| 2026-12-13 | 02 Design | Flows (10), screens (9 + dialogs), design system (contrast measured), 6 design decisions with options; clickable prototype (AR/EN, roles, all BR messages) | ~2.5h | Drafting specs and prototype; headless-browser screenshots; scripted scenarios | Headless screenshots found 4 layout defects the code check missed (map height, mobile overflow, filters on mobile, admin tables on mobile) + 1 navigation dead end (Users unreachable on mobile); removed an assumed asset-number format and an unverified claim from the docs |
| 2026-12-13 | Method | Skill retro (product-designer, in use): added "look at it" step (screenshots at 390/1280 px + scripted rule scenarios) and 3 checklist lines, each tied to a defect found above | — | — | Chrome extension not connected → used local headless Chrome; mobile width needs an iframe (headless minimum window width) |

## Gates
| Gate | Date | Result | Evidence |
|---|---|---|---|
| G1 Business approved | 2026-12-13 | **APPROVED** — spec v1.2 (after 2 question rounds + 2 reviews) | bo-answers/2026-12-13-g1-approval.md |
| G2 Design approved | — | Ready for BO review | docs/02-design/, prototype, screenshots |
| G3 Readiness (before manager review) | — | — | — |
| G4 Implementation done | — | — | — |
| G5 QA exit | — | — | — |
| G6 Released | — | — | — |
