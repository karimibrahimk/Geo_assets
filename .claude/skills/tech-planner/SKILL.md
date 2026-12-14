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

## Implementation patterns (tech spec section "Implementation patterns")
Before writing tasks, write the **shared engineering patterns** once (P-01, P-02, …). Tasks then reference them instead of repeating them. No code: the "how", decided.

Cover each of these that the product has:
- endpoint shape and the current-user check;
- the order of normalising and validating input;
- transactions, and which races the database constraints catch;
- concurrency (version check);
- rules that span several rows (for example "at least one Admin") under parallel requests;
- generated identifiers;
- consistency between files and the database;
- the error model (status + code);
- the API client: retries and offline;
- UI state shared between views;
- time and dates;
- logging;
- the test pattern: a real database where behaviour depends on it, and test-data builders;
- rules shared between two languages.

## Task format
```
### T-07 — <verb + outcome>   Size: S (15 min)   Feature: F-03   FRs: FR-012   Rules: BR-12   AC: FR-012 AC1–AC3   ADR: …   Patterns: P-03, P-04
**How:** the engineering steps (or "as P-xx" + what is specific to this task)
**Verification:** the test or command that proves it
**Build deps:** code that must exist first · **Test deps:** what the tests need (prefer builders) · **Files:** likely touched
```

## Engineering completeness checklist (every task, DEC-52)
For each task, answer every row that applies. "n/a" is allowed only with a reason the reviewer can see.

| # | Question the task's How must answer |
|---|---|
| E1 | Data: which tables and columns, and which constraints guard the rule in the database? |
| E2 | Transaction: what is one unit, at which isolation level, and what happens on failure (nothing half-saved)? |
| E3 | Concurrency: what happens if two users do this at once (version check, lock, unique index, sequence)? Is there a parallel test? |
| E4 | Errors: which status + code for each refusal? Does the form keep the input? |
| E5 | Files and external services: in what order are the steps done, and what is cleaned up on failure? |
| E6 | State: where does UI state live (URL, server, component), and how do views stay in sync? |
| E7 | Security: who may call it, what is validated on the server, and what is never logged? |
| E8 | Tests: the unit / API / E2E split; boundary values; a real database where needed; build deps vs test deps |
- Sizes XS–L, each with a wall-time estimate based on **measured** throughput (`scripts/measure-session.cjs`), not on guesses.
- Split any task larger than L, or with "and" in its title.
- Separate **build** dependencies from **test** dependencies.
- Give the critical path.
- Estimate the whole remaining cycle (implementation, QA, bug fixing + retest, release), with ranges and a re-forecast checkpoint.
- Slice **vertically** (one user-visible path end-to-end); a big feature = several slices, each runnable.
- Every MUST FR and every BR is covered by at least one task; optional FRs (COULD) are separate, last tasks.

## Finish
Run `readiness-check`. Only PASS allows the manager review.
