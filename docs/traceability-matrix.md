# Traceability Matrix & Feature Tracker

> **Single source of truth for status and progress.** How it is used (statuses, done rules, bugs, change requests,
> release readiness): `docs/methodology.md` §3–§5. Bugs live as GitHub Issues (`bug` label) and are referenced here by `#n`.
> Updated at every phase gate and whenever a task, test or bug changes state.
> State: **G2 approved (DEC-43) — Phase 03 Engineering Planning in progress; no implementation before its explicit approval** (2026-12-13).

## A. Feature tracker

Progress = done tasks ÷ total tasks · Verified = passed mandatory TCs ÷ total mandatory TCs.
A feature is `Done` only when the Definition of Done (methodology §3.2) holds.

| Feature | Status | MUST FRs | Rules | Tasks done / total | Mandatory TC passed / total | Open bugs | Progress | Verified |
|---|---|---|---|---|---|---|---|---|
| F-01 Sign-in & users | Designed (G2 approved) | 9 | BR-01…05, 19 | – | – | – | – | – |
| F-02 Assets | Designed (G2 approved) | 9 | BR-06…10, 12, 17, 19 | – | – | – | – | – |
| F-03 Categories | Designed (G2 approved) | 5 | BR-14, 15, 19 | – | – | – | – | – |
| F-04 Map | Designed (G2 approved) | 7 (+1 COULD) | BR-07, 11…13, 16 | – | – | – | – | – |
| F-05 Dashboard | Designed (G2 approved) | 3 | BR-09, 12 | – | – | – | – | – |
| F-06 Bilingual | Designed (G2 approved) | 2 | BR-07, 17, 18 | – | – | – | – | – |
| F-07 Responsive | Designed (G2 approved) | 1 | — | – | – | – | – | – |

## B. Requirement chain

Columns fill phase by phase: SCR (Phase 02 — `n/a` for back-end / rule-only FRs, with how it is verified),
ADR + Tasks (Phase 03), Commits (Phase 04), TC + Result (Phase 05), Bugs (#issue), REL (Phase 06).

| FR | Class | Rules | DEC | SCR | ADR | Tasks | TC | Result | Bugs | REL |
|---|---|---|---|---|---|---|---|---|---|---|
| FR-001 | MUST | BR-02, 05 | DEC-01, 20, 21 | SCR-01 | | | | NOT RUN | | |
| FR-002 | MUST | BR-01 | — (brief) | SCR-02 | | | | NOT RUN | | |
| FR-003 | MUST | BR-01, 02 | DEC-02 | SCR-02, all; AC4 n/a (API test) | | | | NOT RUN | | |
| FR-004 | MUST | BR-05, 19 | DEC-01, 20, 21, 41 | SCR-09 | | | | NOT RUN | | |
| FR-005 | MUST | BR-02, 03, 05, 19 | DEC-20, 22, 41 | SCR-09; AC2 n/a (API test) | | | | NOT RUN | | |
| FR-006 | MUST | BR-02, 03, 04 | DEC-01, 22 | SCR-09, SCR-01 | | | | NOT RUN | | |
| FR-007 | MUST | BR-03, 05 | DEC-21, 40 | SCR-09, SCR-01 | | | | NOT RUN | | |
| FR-008 | MUST | BR-04 | DEC-01 | SCR-01 (absence) | | | | NOT RUN | | |
| FR-009 | MUST | BR-04 | DEC-22 | SCR-09 (absence) + API test | | | | NOT RUN | | |
| FR-010 | MUST | BR-06, 08, 10, 11, 13, 17, 19 | DEC-03, 06, 30, 31 | SCR-06 | | | | NOT RUN | | |
| FR-011 | MUST | BR-06…09, 11, 13, 19 | DEC-11, 30, 31 | SCR-06 | | | | NOT RUN | | |
| FR-012 | MUST | BR-06, 12 | DEC-12 | SCR-05, SCR-03 | | | | NOT RUN | | |
| FR-013 | MUST | BR-01, 12 | — (brief) | SCR-05 | | | | NOT RUN | | |
| FR-014 | MUST | BR-09 | DEC-11 | SCR-06; AC2 n/a (API test) | | | | NOT RUN | | |
| FR-015 | MUST | BR-10 | DEC-06 | SCR-06, SCR-05 | | | | NOT RUN | | |
| FR-016 | MUST | BR-12 | DEC-14 | SCR-04 | | | | NOT RUN | | |
| FR-017 | MUST | BR-06 | DEC-04 | n/a (server; read-only on SCR-05/06) | | | | NOT RUN | | |
| FR-018 | MUST | BR-07 | DEC-07, 08 | n/a (server; read-only on SCR-05/06) | | | | NOT RUN | | |
| FR-020 | MUST | BR-14, 19 | DEC-05, 24, 41 | SCR-08 | | | | NOT RUN | | |
| FR-021 | MUST | BR-08 | DEC-06 | SCR-06 | | | | NOT RUN | | |
| FR-022 | MUST | BR-14, 19 | DEC-13, 24, 41 | SCR-08 | | | | NOT RUN | | |
| FR-023 | MUST | BR-15 | DEC-13, 29 | SCR-08 | | | | NOT RUN | | |
| FR-024 | MUST | BR-14 | DEC-13, 16 | n/a (seed; visible on SCR-08) | | | | NOT RUN | | |
| FR-030 | MUST | BR-11 | DEC-09 | SCR-06 | | | | NOT RUN | | |
| FR-031 | MUST | BR-12 | — (brief) | SCR-03 | | | | NOT RUN | | |
| FR-032 | MUST | BR-09 | DEC-38 | SCR-03, 04, 05 | | | | NOT RUN | | |
| FR-033 | MUST | BR-01 | — (brief) | SCR-03 | | | | NOT RUN | | |
| FR-034 | MUST | BR-07, 12, 16 | DEC-14, 25, 39 | SCR-03, SCR-04 | | | | NOT RUN | | |
| FR-035 | MUST | BR-12, 13 | DEC-10, 23 | SCR-06 (dialog) | | | | NOT RUN | | |
| FR-036 | MUST | BR-11 | DEC-09 | SCR-06; AC3 n/a (API test) | | | | NOT RUN | | |
| FR-037 | COULD | BR-11 | DEC-26 | SCR-06 | | | | NOT RUN | | |
| FR-040 | MUST | BR-01, 12 | DEC-02 | SCR-07 | | | | NOT RUN | | |
| FR-041 | MUST | BR-12 | — (brief) | SCR-07 | | | | NOT RUN | | |
| FR-042 | MUST | BR-09, 12 | — (brief) | SCR-07 | | | | NOT RUN | | |
| FR-043 | Dropped | — | DEC-27 → FE-14 | | | | | — | | |
| FR-050 | MUST | BR-17, 18 | DEC-05, 17 | all | | | | NOT RUN | | |
| FR-051 | MUST | BR-07 | DEC-08 | SCR-04, SCR-05 | | | | NOT RUN | | |
| FR-060 | MUST | — | DEC-18, 35 | all | | | | NOT RUN | | |

## C. Non-functional requirements

| NFR | Class | DEC | ADR | TC | Result |
|---|---|---|---|---|---|
| NFR-001 Initial volume (50 users, 10,000 assets) | Core | DEC-36, 37, 42 | | | NOT RUN |
| NFR-002 Page load ≤ 3 s | Core | DEC-32, 34 | | | NOT RUN |
| NFR-003 Server-side authorization | Core | DEC-22 | | | NOT RUN |
| NFR-004 Data protection | Core | DEC-21 | | | NOT RUN |
| NFR-005 Simple UX | Core | — | | | NOT RUN |
| NFR-006 KSA map coverage | Core | DEC-19 | | | NOT RUN |
| NFR-007 Browsers | Core | DEC-35 | | | NOT RUN |
| NFR-008 Logs | Core | DEC-15 | | | NOT RUN |
| NFR-009 Demo data | Core | DEC-16 | | | NOT RUN |
| NFR-010 No unapproved cost | Core | DEC-19 | | | NOT RUN |
| NFR-011 Runnable deliverable | Core | DEC-19 | | | NOT RUN |
| NFR-012 No silent lost update | Needs study | DEC-28 | | | — |
| NFR-013 Accessibility basics | Core | DEC-38 | | | NOT RUN |
| NFR-014 Search / filter ≤ 2 s | Core | DEC-33, 34 | | | NOT RUN |
| NFR-015 Scalability to 250 users / 50,000 assets without redesign (measured, documented) | Core | DEC-42 | | | NOT RUN |

## D. Change requests

| CR | Date | Change | Impacted (from this matrix) | Re-approval | Status |
|---|---|---|---|---|---|
| CR-01 | 2026-12-13 | Category gets a map icon (Admin picks one per category); markers show it (DD-08) | BR-14 (category data), FR-020, FR-022, FR-024, FR-031, FR-033; SCR-03, SCR-08 | **Yes — new data attribute → BO** | **Future Enhancement** (DEC-44) — not in scope |
| CR-02 | 2026-12-13 | Filters accept several values: several categories and/or several statuses at once (OR inside a filter, AND across filters); KPI status tiles toggle (DD-13). Requested by the user | FR-034 (AC5, new AC if approved), FR-016, NFR-014; SCR-03, SCR-04; UF-04 | **Yes — filter behaviour not stated in spec v1.2 → BO** | **Future Enhancement** (DEC-45) — FR-034 unchanged |
