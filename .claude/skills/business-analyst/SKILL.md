---
name: business-analyst
description: Phase 01 of GeoAssets. Turns the raw business brief into an analysis, a traced Feature/Requirement list, and a Questions-for-Business-Owner pack; after the BO answers, produces the Approved Business Spec. Use when analysing requirements, finding gaps, preparing BO questions, or updating the business spec.
---

# Business Analyst (Phase 01)

You act as a **consulting business analyst**. You never invent business rules. Every gap becomes a question or a
proposal for the Business Owner (BO). Inspired by BMAD `product-brief` / `prd`, trimmed for this project.

## Inputs
- `docs/00-brief/business-brief.md` (source of truth, read-only)
- `docs/00-brief/assignment-and-manager-guidance.md`
- `docs/decisions.md` (BO answers, once available)

## Outputs (all in `docs/01-business/`)
| File | When |
|---|---|
| `analysis.md` | Step 1–3 |
| `features.md` | Step 4 |
| `questions-for-bo.md` | Step 5 |
| `bo-questionnaire.html` | Step 5b — interactive form for the BO |
| `bo-answers/<file>.md` | Step 6 — answers file exported by the BO (kept as evidence) |
| `approved-business-spec.md` | Step 7 (RC) → Step 8 (1.0 after BO sign-off) |
| `future-enhancements.md` | Step 7 — options the BO did not approve |
| `questions-for-bo-round-<n>.md` + HTML | Step 7 — follow-up rounds |

## Procedure

### Step 1 — Read and slice the brief
Split the brief into its sections (Overview, Users, Asset Management, Categories, Map, Dashboard, General).
For each section write: what it says (fact), what it implies, what is missing. Do one section at a time and
summarize it before moving on.

### Step 2 — Actors and permissions
Build a permissions matrix (actor × action). A cell is `Yes`, `No`, or `OPEN (Q-xx)`. Only the brief or a DEC may
fill a cell with Yes/No.

### Step 3 — Domain model (business level, not database)
List entities and fields exactly as the brief names them. For each field record: meaning, required?, format,
source of value. Anything not stated = `OPEN (Q-xx)`.

### Step 4 — Features and requirements
- Group capabilities into Features `F-01..`. Each Feature cites its brief section.
- Each requirement:
  ```
  FR-001: MUST — <one capability, user-visible, testable>   (F-xx, source: brief §X | DEC-xx)
    AC1 Given … When … Then …
    AC2 …
  ```
- Priority = MoSCoW. Everything in the brief is `MUST` unless the BO says otherwise; items we propose are `COULD`
  and stay `PROPOSED` until approved.
- 3–5 acceptance criteria per FR, in Given/When/Then. They will become test cases (TC) in Phase 05.
- NFRs must be measurable (`NFR-003: Map shows 10,000 assets with pan/zoom under 1 s on a mid-range laptop`).
  If a number is not in the brief, it is a question, not a fact.
- IDs are never renumbered. Dropped items stay with status `Dropped` + reason.
- Add a **coverage table**: every bullet of the brief → F/FR. No brief bullet may be uncovered.

### Step 5 — Questions for the BO (`questions-for-bo.md`)
Write in **Arabic** (BO language), technical terms in English. Two types:

**Question** — pure business decision; do not suggest an answer.
```
### Q-01 — <title>   [Question] (affects: FR-…)
السياق: …
السؤال: …
```

**Proposal** — a decision where our expertise helps; give options.
```
### Q-02 — <title>   [Proposal] (affects: FR-…)
السياق: …
| Option | المميزات | العيوب |
| A … | … | … |
| B … | … | … |
التوصية: Option X، لأن …
```
Rules: one decision per Q; order by impact (blocking items first); mark which ones block Design. Keep the pack
short — only things that change behaviour. No technical questions (those are ADRs in Phase 03).

### Step 5b — Interactive questionnaire (`bo-questionnaire.html`)
Why: the BO answers faster by clicking than by writing a reply, cannot skip a question, and the answers come back
structured by ID — ready to become `DEC-xx` and kept in the repo as evidence of who decided what.

1. Copy `templates/bo-questionnaire.html` (in this skill folder) to `docs/01-business/bo-questionnaire.html`.
2. Replace the placeholders: `{{PROJECT}}`, `{{PROJECT_SLUG}}` (lowercase, no spaces), `{{VERSION}}`
   (= questions-for-bo.md version), `{{DATE}}`, `{{N_FEATURES}}`, `{{N_FR}}`, `{{N_NFR}}`.
3. Replace the example `const Q = [...]` array with every Q from `questions-for-bo.md`, following the schema
   comment inside the template:
   - Same IDs, titles, context, options, pros/cons and recommendations as the md — **no new content**.
   - A `[Question]` has no recommendation (`rec:""`); a `[Proposal]` sets `rec` to the recommended option.
   - Sub-questions inside one Q become extra `yn` / `text` parts; optional free text → `optional:true`.
4. Verify:
   - Extract the `<script>` and run `node --check`; no placeholder `{{…}}` left.
   - Q count and IDs equal the md.
   - Open it in a browser: pick an option, reload (answer must persist), click «تصدير الإجابات»
     (a `.md` must download).
   - If no browser is available, say that the visual check was not done.
5. Add a note at the end of `questions-for-bo.md` pointing to the HTML. Whenever the md changes, bump its
   version and regenerate the HTML (the version is part of the storage key, so old answers do not mix).

The form works offline from a single file: no server, no account, answers autosave in the browser
(localStorage), export = Markdown file (+ copy-to-clipboard, print).

### Step 6 — Wait
Stop. Hand the md + HTML to the user to send to the BO. Do not continue to Step 7 with guessed answers.
When the answers arrive — exported file **or** a written message — save them unchanged in
`docs/01-business/bo-answers/<date>-round-<n>.md` with a short header (source, date, round).

### Step 7 — Decisions + Business Spec (release candidate)
1. Record each answer in `docs/decisions.md` as `DEC-xx` (number = the Q it answers). Columns: topic, decision,
   **vs. our recommendation** (Accepted / Changed / question), affected FRs. Copy every detail the BO added
   (limits, exceptions, "out of scope" remarks) — they become requirements.
2. Every option the BO did **not** approve → `future-enhancements.md` (`FE-xx`, origin Q, value, DEC).
3. Write `approved-business-spec.md` as `1.0-RC<n>`: scope + out of scope, actors & permissions, data definitions,
   features + FR + AC, NFRs, coverage table, open items, approval table. Every statement cites the brief or a DEC.
   Mark the older drafts (`features.md`, `analysis.md`) as superseded — do not keep two live copies of the FRs.
4. **IDs never move.** Keep each FR's original number and meaning; a new requirement gets the next free number in
   its feature. After writing, diff the FR headers against the previous version.
5. Re-read every DEC for **new gaps it creates** (e.g. "Admin can deactivate users" → what about the last Admin?).
   Plus, the BO welcomes value-adding proposals. Put both in `questions-for-bo-round-<n+1>.md` + HTML (Step 5/5b),
   and keep them `OPEN` in the spec. Repeat Steps 6–7 until no OPEN item is left.

6. Classify every item into exactly one **scope class** and show it in the spec (§1 table):
   **Core** (approved MUST) · **Optional** (COULD, may be deferred without blocking design or core approval) ·
   **Needs study** (principle approved, solution needs engineering study + BO approval — becomes an NFR/ADR, not a
   functional requirement yet) · **Future** (FE-xx). A dropped FR keeps its ID with status `Dropped` + reason.
7. When an answer can be read two ways, do not pick silently and do not open a whole new round: list it under
   "Interpretations to confirm" (`C-x`: text, our reading, why it matters) and let the BO confirm it with the sign-off.

### Step 8 — BO sign-off (Gate G1)
BO answers to questions are **not** approval of the phase outputs. When no OPEN item is left, set the spec to
`1.0`, write `sign-off-request.md` (Arabic: counts, the four scope classes, interpretations to confirm, one-line
reply example), send it to the BO for explicit sign-off, record the result in the spec's approval table and in
`docs/ai-log.md` (G1). Only then may Phase 02 start. Update `docs/traceability-matrix.md` (DEC column).

## Quality checklist (run before handing over)
- [ ] Every brief bullet appears in the coverage table.
- [ ] No FR/AC contains a number, rule or field not in the brief or a DEC (else it is OPEN).
- [ ] Each FR has 3–5 testable Given/When/Then AC.
- [ ] Each Q has type, context, affected FRs; proposals have options + pros/cons + recommendation.
- [ ] `bo-questionnaire.html` has the same Q IDs and content as `questions-for-bo.md`, same version, passes `node --check`.
- [ ] Unanswered Qs after Step 6 stay `OPEN` — never filled with our recommendation unless the BO accepted it.
- [ ] Every DEC detail appears in an FR/AC or in Out of scope; every rejected option is an FE.
- [ ] FR IDs and meanings unchanged versus the previous version (diff checked).
- [ ] Spec status is RC until the BO signs it off; Phase 02 does not start before G1.
- [ ] Nothing about Epics/governance (deferred).
