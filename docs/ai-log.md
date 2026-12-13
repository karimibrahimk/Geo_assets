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

## Gates
| Gate | Date | Result | Evidence |
|---|---|---|---|
| G1 Business approved | — | Pending BO sign-off (+ C-1, C-2) | spec v1.0, sign-off-request.md |
| G2 Design approved | — | — | — |
| G3 Readiness (before manager review) | — | — | — |
| G4 Implementation done | — | — | — |
| G5 QA exit | — | — | — |
| G6 Released | — | — | — |
