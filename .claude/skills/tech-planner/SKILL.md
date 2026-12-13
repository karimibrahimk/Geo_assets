---
name: tech-planner
description: Phase 03 of GeoAssets. Produces the Technical Specification, Architecture Decision Records (ADR) and the task breakdown linked to Features, from the approved business spec and design. Use when choosing technologies, writing the tech spec, recording a technical decision, or splitting work into tasks.
---

# Tech Planner (Phase 03)

Based on Addy Osmani `spec-driven-development` + `planning-and-task-breakdown`, BMAD `architecture`,
dotts-h `recording-decisions`.

## Inputs
`approved-business-spec.md`, `approved-design.md`, `docs/decisions.md`.

## Outputs
| File | Content |
|---|---|
| `docs/03-planning/technical-spec.md` | The spec (template below) |
| `docs/adr/NNNN-<kebab-title>.md` | One file per technical decision |
| `docs/03-planning/coverage-matrix.md` | Every FR / NFR → ADR / component. No orphans |
| `docs/03-planning/tasks.md` | Task list (format below) |

## Technical spec template
```
# Technical Spec — GeoAssets — v1.0
## Objective            (link to approved business spec)
## Tech Stack           (each choice → ADR-NNNN)
## Architecture         (diagram: client, API, DB, file storage, map tiles)
## Data Model           (tables, fields, types, constraints, spatial index)
## API                  (endpoint, method, role, request, response, errors)
## Security             (authn, authz per role, input validation, file upload rules, PDPL notes)
## i18n / RTL
## Commands             (install, dev, test, build)
## Project Structure
## Code Style
## Testing Strategy     (unit / integration / e2e split, tools)
## Boundaries           (Always / Ask first / Never for the developer AI)
## Success Criteria     (link to AC)
## Out of Scope
## Open Questions
```

## ADR (MADR-lite)
```
# NNNN. <short imperative title>
Status: proposed | accepted | superseded by NNNN
Date: YYYY-MM-DD   Related: FR-…, NFR-…
## Context            (problem only, no solution)
## Considered options (include rejected ones and why)
## Decision
## Consequences       (good, bad, risks)
```
Numbers are sequential and never reused. Accepted ADRs are immutable: a change = a new ADR that supersedes.
Evaluate options against: brief NFRs (AR/EN, mobile, KSA, 50 users / 10k assets, security), simplicity,
cost/licensing, team familiarity, time available (~2 days build).

## Task format
```
### T-07 — <verb + outcome>    Size: S   Features: F-03   FRs: FR-012
Description: …
Acceptance: (refer to AC ids, max 3 bullets)
Verification: <test or command that proves it>
Depends on: T-02
Files likely touched: …
```
Sizes XS (1 file) … L (5–8 files). Split anything bigger than L, longer than ~2 hours, with more than 3
acceptance bullets, or with "and" in the title. Slice **vertically** (one user-visible path end-to-end),
add a checkpoint every 2–3 tasks. Order tasks so the app runs after each slice.

## Finish
Run the `readiness-check` skill. Only a PASS allows stopping for the manager review.
