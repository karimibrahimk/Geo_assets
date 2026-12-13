---
name: tech-planner
description: Phase 03 engineering planning. Produces the technical specification, architecture decision records (ADR) with alternatives and cost, and a task breakdown linked to features, requirements and rules, from the signed-off business spec and design. Use when choosing technologies, writing the tech spec, recording a technical decision, or splitting work into tasks.
---

# Tech Planner (Phase 03)

Origin: Addy Osmani `spec-driven-development` + `planning-and-task-breakdown`, BMAD `architecture`, dotts-h
`recording-decisions` (see `docs/methodology.md` §6). **No architecture is assumed** — every structural choice
(single app or front/back split, database, map library, auth mechanism, build artifacts) is an ADR.

## Entry condition
G1 and G2 recorded. Otherwise stop.

## Outputs
| File | Content |
|---|---|
| `docs/03-planning/technical-spec.md` | The spec (sections below — include only those that apply) |
| `docs/adr/NNNN-<title>.md` | One file per decision |
| `docs/03-planning/tasks.md` | Tasks (format below) |
| traceability matrix | ADR and Tasks columns filled |

## Technical spec sections
Objective · Architecture (components **as decided in ADRs**) · Data model · Interfaces · Security (as decided) ·
i18n/RTL · Performance test conditions (DEC: defined here) · Commands (install, run, test, build) · Project
structure · Code style · Testing strategy · Boundaries (Always / Ask first / Never) · Out of scope · Open questions.

## ADR (MADR-lite)
```
# NNNN. <short imperative title>
Status: proposed | accepted | superseded by NNNN      Date:      Related: FR/NFR/BR/DEC
## Context            (problem only)
## Considered options (each: pros, cons, cost / licence, effort)
## Decision + why
## Consequences       (good, bad, risks)
```
- Sequential, never reused; accepted ADRs are immutable (a change = new ADR that supersedes).
- Decide against: the NFRs, simplicity, cost (DEC: no paid service without need; any cost → BO approval first),
  team familiarity, time available.
- **Needs-study items** (e.g. NFR-012): ADR with alternatives, cost and recommendation, status `proposed`; send to
  the BO; it becomes a requirement only after approval.

## Task format
```
### T-07 — <verb + outcome>   Size: S   Feature: F-03   FRs: FR-012   Rules: BR-12   AC: FR-012 AC1–AC3
Description · Verification (test/command that proves it) · Depends on · Files likely touched
```
- Sizes XS–L; split anything larger, longer than ~2 h, or with "and" in the title.
- Slice **vertically** (one user-visible path end-to-end); a big feature = several slices, each runnable.
- Every MUST FR and every BR is covered by at least one task; optional FRs (COULD) are separate, last tasks.

## Finish
Run `readiness-check`. Only PASS allows the manager review.
