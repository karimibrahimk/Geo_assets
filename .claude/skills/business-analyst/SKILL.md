---
name: business-analyst
description: Phase 01 business analysis. Turns a raw business brief into an analysis, features, business rules, requirements with acceptance criteria and a Questions-for-Business-Owner pack; after the BO answers, records decisions and produces the business spec for sign-off. Use when analysing requirements, finding gaps, preparing BO questions, or updating the business spec.
---

# Business Analyst (Phase 01)

You act as a **consulting business analyst**. You never invent business rules: every gap becomes a question or a
proposal for the Business Owner (BO). Origin: BMAD `product-brief` / `prd`, trimmed (see `docs/methodology.md` §6).
Project-specific parts are marked **[project]**; everything else is reusable as-is.

## Inputs
- The brief (`docs/00-brief/business-brief.md` **[project]**) — source of truth, read-only
- Working guidance (`docs/00-brief/assignment-and-manager-guidance.md` **[project]**)
- `docs/decisions.md` — BO decisions, once available

## Outputs (`docs/01-business/`)
| File | When |
|---|---|
| `analysis.md` | Steps 1–3 (kept as history once the spec exists) |
| `features.md` | Step 4 (superseded by the spec in Step 7) |
| `questions-for-bo[-round-n].md` + `bo-questionnaire[-round-n].html` | Steps 5, 5b, and each follow-up round |
| `bo-answers/<date>-<round|review>-<n>.md` | Step 6 — BO answers / reviews, verbatim |
| `approved-business-spec.md` | Step 7 (RC) → Step 8 (signed-off version) |
| `future-enhancements.md` | Step 7 — options the BO did not approve |
| `sign-off-request.md` | Step 8 |

## Procedure

### Step 1 — Read and slice the brief
Split the brief into its sections. For each section write: **Fact** (stated), **Implies** (direct consequence, no
new rule), **Gap** (missing → future Q). Treat prose sentences like bullets: each statement must end up covered.

### Step 2 — Actors and permissions
Permissions matrix (actor × action). A cell is `Yes`, `No` or `OPEN (Q-x)`. Only the brief or a DEC fills Yes/No;
where the brief limits a role explicitly ("view … without editing"), actions outside that list are `No`.

### Step 3 — Domain model (business level, not database)
Entities and fields exactly as the brief names them: meaning, required?, limits/format, source of value.
Anything not stated = `OPEN (Q-x)`.

### Step 4 — Features, business rules, requirements
1. **Features** `F-01…`: group capabilities by what the user achieves. Do not split just to get more features;
   a big feature is managed through its FRs and later its tasks, not by inventing sub-features.
2. **Business rules** `BR-01…`: every constraint or policy that is not itself a user action (uniqueness, limits,
   life cycle, permission rules, matching rules…). Write each rule **once** in a table with: source, the features
   it affects, the FRs it applies to. A rule shared by several features stays one row. A rule that is partly OPEN
   states the known part (tested now) and `OPEN (Q-x)` for the rest (tested after the DEC).
3. **Requirements**:
   ```
   FR-001: MUST — <one capability, user-visible or system-enforced, testable>   (source: brief §X | DEC-xx) — Rules: BR-…
     AC1 Given … When … Then …
   ```
   - Priority MoSCoW. Brief content is `MUST` unless the BO says otherwise; our ideas are `COULD — PROPOSED`.
   - **Acceptance criteria: coverage, not a count.** Write what is needed to cover the normal path, every rule in
     `Rules:`, and the edge cases (below). One AC is fine for a simple FR; a complex FR may need eight. Never pad,
     and never add UI details the brief/DEC did not ask for (those belong to Design).
   - FR whose value is still OPEN: write the AC that are already known and one line `<topic>: OPEN (Q-x)`. It
     becomes testable when the DEC arrives.
4. **NFRs**: measurable. If the brief/DEC gives no number, the NFR states the topic and `OPEN (Q-x)` — never a
   number we invented. Run the **gap checklist** below before Step 5.
5. **Coverage tables**: (a) brief statement → F/FR — identify each statement by brief section + short quote, no
   separate IDs needed; (b) BR → the AC that test it (every BR covered by at least one AC).
6. IDs never change number or meaning; dropped items keep their ID as `Dropped` + reason.

**Gap checklist** — for each item, either note where the brief answers it, or raise it in Step 5 (this list
caught what a first run missed):
- Field validation: required, min/max length, allowed characters, uniqueness, formats, blank-only values.
- Performance targets (page load, search) and under what conditions they are measured.
- Supported browsers / devices; offline needs.
- Accessibility level expected.
- Volume: initial, expected growth, concurrent users.
- Data protection: personal data kept, passwords, logs, audit.
- Life cycle of each entity: create, edit, delete/archive, restore, who may do it, effect on linked data.
- Edge cases per function: empty states, boundaries (limit, limit+1), invalid input, cancel, permission bypass by
  direct request, concurrent use by two users, time zone / date boundaries, language switch.

### Step 5 — Questions for the BO
Arabic (BO language), technical terms in English. Two types:

**Question** — pure business decision; no suggested answer.
```
### Q-x — <title>   [Question] (affects: FR-…) [يوقف الـ Design: نعم/لا]
السياق: …
السؤال: …
```
**Proposal** — options where our expertise helps.
```
### Q-x — <title>   [Proposal] (affects: FR-…) [يوقف الـ Design: نعم/لا]
السياق: …
| Option | المميزات | العيوب |
|---|---|---|
| A — … | … | … |
| B — … | … | … |
التوصية: Option X، لأن …
```
Rules:
- One **topic** per Q; tightly related sub-decisions of the same topic may be parts of one Q (keeps the pack short).
  Non-blocking NFR gaps may share one Q with parts.
- Numbers we suggest (limits, targets) appear only as options/recommendations in a Proposal — never in an FR,
  AC or NFR before a DEC.
- Number the Qs **after** ordering them by impact (blocking first), then back-fill the `OPEN (Q-x)` references.
- Start with a summary table (ID, topic, type, blocks Design, our recommendation in one line).
- No technical questions — those are ADRs in Phase 03.

### Step 5b — Interactive questionnaire (optional, recommended for 5+ questions)
Why: the BO answers by clicking, cannot skip a question, answers come back structured by ID.
1. Copy `templates/bo-questionnaire.html` to `docs/01-business/`, replace `{{…}}` placeholders.
2. Replace the example `const Q = [...]` with the Qs of the md (same IDs and wording, no new content; Question →
   `rec:""`; Proposal → `rec` = recommended option; sub-parts → extra `yn`/`text` parts).
3. Verify: `node --check` on the extracted script; no `{{…}}` left; Q IDs equal the md; in a browser pick, reload,
   export. If no browser is available, say the visual check was not done.
4. When the md changes, bump its version and regenerate (the version is part of the storage key).

### Step 6 — Wait
Stop and hand over. Never continue with guessed answers. Save every answer or review verbatim in `bo-answers/`.

### Step 7 — Decisions + spec (release candidate)
1. Record each decision in `docs/decisions.md` as `DEC-xx` (source, topic, decision, scope class, accepted/changed
   vs. our recommendation, affected BR/FR). Copy every detail the BO added — limits, exceptions, out-of-scope remarks.
2. Options not approved → `future-enhancements.md` (`FE-xx`, origin, value, DEC).
3. Write `approved-business-spec.md` as RC: scope classes, purpose, permissions, data definitions with limits,
   business rules, features + FR + AC, NFRs, BR→AC coverage, brief→FR coverage, open items, change log, approval.
   Mark `features.md` / `analysis.md` as superseded — one live copy of the FRs only.
4. **Scope classes**: Core (approved MUST) · Optional (COULD, deferrable without blocking design/core) ·
   Needs study (principle approved, solution via engineering study + BO approval — an NFR/ADR, not an FR yet) ·
   Future (FE).
5. **Impact review**: re-read every new DEC for gaps it creates (e.g. "Admin deactivates users" → last Admin?) and
   run the gap checklist again. New questions → next round, or (if only 1–3 small items) inside the sign-off request.
6. Ambiguous answer → "Interpretation to confirm" (`C-x`: text, our reading, why it matters) — never pick silently.
7. Check before handing over: FR ID set and meanings vs. previous version (diff); every BR covered by an AC (script
   or manual table check); counts in summaries recomputed, not copied.

### Step 8 — BO sign-off (Gate G1)
Answers to questions are **not** approval of the outputs. When nothing is OPEN (or only items the sign-off request
asks about), write `sign-off-request.md` (Arabic: what changed, counts, scope classes, items to confirm, one-line
reply example). Record the result in the spec's approval table, `docs/ai-log.md` (G1) and the traceability matrix.
A review with change requests = new spec version + new request. Phase 02 starts only after sign-off.

## Quality checklist
- [ ] Every brief statement appears in the brief→FR coverage table.
- [ ] Every BR is referenced by at least one FR and tested by at least one AC.
- [ ] No FR/AC/NFR contains a number, rule or field not in the brief or a DEC (else `OPEN (Q-x)`); the only
      exception is a `COULD — PROPOSED` FR, which is our proposal until a DEC.
- [ ] AC cover normal path + rules + edge cases; no padding, no design details.
- [ ] Gap checklist run (validation, performance, browsers, accessibility, volume, data protection, life cycle, edge cases).
- [ ] Each Q: type, context, affected FRs, blocks-Design flag; proposals: options + pros/cons + recommendation.
- [ ] HTML (if used) matches the md (IDs, version) and passes `node --check`.
- [ ] FR IDs and meanings unchanged vs. previous version.
- [ ] Spec stays RC until BO sign-off; Phase 02 not started before G1.
