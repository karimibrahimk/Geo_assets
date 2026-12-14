# Traceability Matrix & Feature Tracker

> **Single source of truth for status and progress.** How it is used (statuses, done rules, bugs, change requests,
> release readiness): `docs/methodology.md` §3–§5. Bugs live as GitHub Issues (`bug` label) and are referenced here by `#n`.
> Updated at every phase gate and whenever a task, test or bug changes state.
> State: **G3 approved (DEC-53); CR-03 approved (DEC-59): back end Node.js + SQLite — Phase 04 Implementation in progress (M0 rebuild)** (2026-12-14).

## A. Feature tracker

Progress = done tasks ÷ total tasks · Verified = passed mandatory TCs ÷ total mandatory TCs.
A feature is `Done` only when the Definition of Done (methodology §3.2) holds.

| Feature | Status | MUST FRs | Rules | Tasks done / total | Mandatory TC passed / total | Open bugs | Progress | Verified |
|---|---|---|---|---|---|---|---|---|
| F-01 Sign-in & users | Planned (G3 approved) | 9 | BR-01…05, 19 | 0 / 6 | – | – | – | – |
| F-02 Assets | Planned (G3 approved) | 9 | BR-06…10, 12, 17, 19 | 0 / 7 | – | – | – | – |
| F-03 Categories | Planned (G3 approved) | 5 | BR-14, 15, 19 | 0 / 3 | – | – | – | – |
| F-04 Map | Planned (G3 approved) | 7 (+1 COULD) | BR-07, 11…13, 16 | 0 / 7 (+ T-39, DEC-55) | – | – | – | – |
| F-05 Dashboard | Planned (G3 approved) | 3 | BR-09, 12 | 0 / 1 | – | – | – | – |
| F-06 Bilingual | Planned (G3 approved) | 2 | BR-07, 17, 18 | 0 / 3 | – | – | – | – |
| F-07 Responsive | Planned (G3 approved) | 1 | — | 0 / 3 | – | – | – | – |

## B. Requirement chain

Columns fill phase by phase: SCR (Phase 02 — `n/a` for back-end / rule-only FRs, with how it is verified),
ADR + Tasks (Phase 03), Commits (Phase 04), TC + Result (Phase 05), Bugs (#issue), REL (Phase 06).

| FR | Class | Rules | DEC | SCR | ADR | Tasks | TC | Result | Bugs | REL |
|---|---|---|---|---|---|---|---|---|---|---|
| FR-001 | MUST | BR-02, 05 | DEC-01, 20, 21 | SCR-01 | 0007 | T-04 | | NOT RUN | | |
| FR-002 | MUST | BR-01 | — (brief) | SCR-02 | — | T-03, T-06, T-10 | | NOT RUN | | |
| FR-003 | MUST | BR-01, 02 | DEC-02 | SCR-02, all; AC4 n/a (API test) | 0005, 0007, 0012 | T-03, T-05, T-13 | | NOT RUN | | |
| FR-004 | MUST | BR-05, 19 | DEC-01, 20, 21, 41 | SCR-09 | — | T-06 | | NOT RUN | | |
| FR-005 | MUST | BR-02, 03, 05, 19 | DEC-20, 22, 41 | SCR-09; AC2 n/a (API test) | 0007 | T-05, T-07 | | NOT RUN | | |
| FR-006 | MUST | BR-02, 03, 04 | DEC-01, 22 | SCR-09, SCR-01 | 0007 | T-05, T-08 | | NOT RUN | | |
| FR-007 | MUST | BR-03, 05 | DEC-21, 40 | SCR-09, SCR-01 | 0007 | T-04, T-09 | | NOT RUN | | |
| FR-008 | MUST | BR-04 | DEC-01 | SCR-01 (absence) | 0007 | T-04 | | NOT RUN | | |
| FR-009 | MUST | BR-04 | DEC-22 | SCR-09 (absence) + API test | — | T-08 | | NOT RUN | | |
| FR-010 | MUST | BR-06, 08, 10, 11, 13, 17, 19 | DEC-03, 06, 30, 31 | SCR-06 | 0008, 0015 | T-16 | | NOT RUN | | |
| FR-011 | MUST | BR-06…09, 11, 13, 19 | DEC-11, 30, 31 | SCR-06 | 0010 (pending BO) | T-20 | | NOT RUN | | |
| FR-012 | MUST | BR-06, 12 | DEC-12 | SCR-05, SCR-03 | — | T-18 | | NOT RUN | | |
| FR-013 | MUST | BR-01, 12 | — (brief) | SCR-05 | — | T-15 | | NOT RUN | | |
| FR-014 | MUST | BR-09 | DEC-11 | SCR-06; AC2 n/a (API test) | 0008, 0015 | T-16 | | NOT RUN | | |
| FR-015 | MUST | BR-10 | DEC-06 | SCR-06, SCR-05 | 0009 | T-21 | | NOT RUN | | |
| FR-016 | MUST | BR-12 | DEC-14 | SCR-04 | 0012, 0013 | T-22, T-34 | | NOT RUN | | |
| FR-017 | MUST | BR-06 | DEC-04 | n/a (server; read-only on SCR-05/06) | 0008, 0015 | T-16 | | NOT RUN | | |
| FR-018 | MUST | BR-07 | DEC-07, 08 | n/a (server; read-only on SCR-05/06) | 0008, 0015 | T-16, T-27 | | NOT RUN | | |
| FR-020 | MUST | BR-14, 19 | DEC-05, 24, 41 | SCR-08 | — | T-10 | | NOT RUN | | |
| FR-021 | MUST | BR-08 | DEC-06 | SCR-06 | 0008, 0015 | T-16 | | NOT RUN | | |
| FR-022 | MUST | BR-14, 19 | DEC-13, 24, 41 | SCR-08 | — | T-11 | | NOT RUN | | |
| FR-023 | MUST | BR-15 | DEC-13, 29 | SCR-08 | — | T-12 | | NOT RUN | | |
| FR-024 | MUST | BR-14 | DEC-13, 16 | n/a (seed; visible on SCR-08) | 0017, 0008 | T-02, T-10 | | NOT RUN | | |
| FR-030 | MUST | BR-11 | DEC-09 | SCR-06 | 0005, 0006 | T-17 | | NOT RUN | | |
| FR-031 | MUST | BR-12 | — (brief) | SCR-03 | 0005, 0012, 0013 | T-13, T-34 | | NOT RUN | | |
| FR-032 | MUST | BR-09 | DEC-38 | SCR-03, 04, 05 | 0005, 0012 | T-13, T-30 | | NOT RUN | | |
| FR-033 | MUST | BR-01 | — (brief) | SCR-03 | — | T-14 | | NOT RUN | | |
| FR-034 | MUST | BR-07, 12, 16 | DEC-14, 25, 39 | SCR-03, SCR-04 | 0012 | T-23, T-24, T-25 | | NOT RUN | | |
| FR-035 | MUST | BR-12, 13 | DEC-10, 23 | SCR-06 (dialog) | 0018 | T-19 | | NOT RUN | | |
| FR-036 | MUST | BR-11 | DEC-09 | SCR-06; AC3 n/a (API test) | 0006 | T-17 | | NOT RUN | | |
| FR-037 | COULD | BR-11 | DEC-26 | SCR-06 | — | T-36 | | NOT RUN | | |
| FR-040 | MUST | BR-01, 12 | DEC-02 | SCR-07 | — | T-26 | | NOT RUN | | |
| FR-041 | MUST | BR-12 | — (brief) | SCR-07 | — | T-26 | | NOT RUN | | |
| FR-042 | MUST | BR-09, 12 | — (brief) | SCR-07 | — | T-26 | | NOT RUN | | |
| FR-043 | Dropped | — | DEC-27 → FE-14 | | | | | — | | |
| FR-050 | MUST | BR-17, 18 | DEC-05, 17 | all | 0015 | T-03, T-33 | | NOT RUN | | |
| FR-051 | MUST | BR-07 | DEC-08 | SCR-04, SCR-05 | 0015 | T-27 | | NOT RUN | | |
| FR-060 | MUST | — | DEC-18, 35 | all | — | T-28, T-29 | | NOT RUN | | |

## C. Non-functional requirements

| NFR | Class | DEC | ADR | Tasks / TC | Result |
|---|---|---|---|---|---|
| NFR-001 Initial volume (50 users, 10,000 assets) | Core | DEC-36, 37, 42 | 0017, 0008, 0012, 0013 | T-02, T-34 | NOT RUN |
| NFR-002 Page load ≤ 3 s | Core | DEC-32, 34 | 0012, 0013 | T-34 | NOT RUN |
| NFR-003 Server-side authorization | Core | DEC-22 | 0007, 0009 | T-05, T-32 | NOT RUN |
| NFR-004 Data protection | Core | DEC-21 | 0007, 0009 | T-32 | NOT RUN |
| NFR-005 Simple UX | Core | — | 0002 | T-03 | NOT RUN |
| NFR-006 KSA map coverage | Core | DEC-19 | 0005, 0012 | T-13, T-39 (DEC-55) | NOT RUN |
| NFR-007 Browsers | Core | DEC-35 | 0013 | T-29 | NOT RUN |
| NFR-008 Logs | Core | DEC-15 | 0011 | T-31 | NOT RUN |
| NFR-009 Demo data | Core | DEC-16 | 0017, 0008, 0014 | T-02 | NOT RUN |
| NFR-010 No unapproved cost | Core | DEC-19 | 0005 (Esri account needs BO approval) | T-13 (no account), T-39 (free tier approved DEC-55; pay-as-you-go off) | NOT RUN |
| NFR-011 Runnable deliverable | Core | DEC-19 | 0001, 0002, 0016, 0013, 0014 | T-01, T-35 | NOT RUN |
| NFR-012 No silent lost update (AC1–AC4) | Core | DEC-28, DEC-48 | 0010 (approved DEC-48), 0017 | T-37 (+ version checks in T-07…T-21) | NOT RUN |
| NFR-013 Accessibility basics | Core | DEC-38 | 0013, 0015 | T-30 | NOT RUN |
| NFR-014 Search / filter ≤ 2 s | Core | DEC-33, 34 | 0012, 0013 | T-34 | NOT RUN |
| NFR-015 Scalability to 250 users / 50,000 assets without redesign (measured, documented) | Core | DEC-42 | 0001, 0017, 0012, 0013 | T-34 | NOT RUN |

## D. Change requests

| CR | Date | Change | Impacted (from this matrix) | Re-approval | Status |
|---|---|---|---|---|---|
| CR-01 | 2026-12-13 | Category gets a map icon (Admin picks one per category); markers show it (DD-08) | BR-14 (category data), FR-020, FR-022, FR-024, FR-031, FR-033; SCR-03, SCR-08 | **Yes — new data attribute → BO** | **Future Enhancement** (DEC-44) — not in scope |
| CR-02 | 2026-12-13 | Filters accept several values: several categories and/or several statuses at once (OR inside a filter, AND across filters); KPI status tiles toggle (DD-13). Requested by the user | FR-034 (AC5, new AC if approved), FR-016, NFR-014; SCR-03, SCR-04; UF-04 | **Yes — filter behaviour not stated in spec v1.2 → BO** | **Future Enhancement** (DEC-45) — FR-034 unchanged |
| CR-03 | 2026-12-14 | Back end changes from ASP.NET Core + SQL Server (ADR-0016, ADR-0017, approved by DEC-54) to **Node.js + SQLite**. Requested by the manager; reason: "we are experimenting". ADR-0019 (supersedes 0016 and 0017; 0003 and 0004 stay superseded, as the earlier studies) | ADR-0016, ADR-0017 → superseded; implementation changes for ADR-0001, 0002, 0006, 0007, 0008 (sequence → counter row), 0009, 0010, 0011, 0012, 0013, 0014, 0015, 0018 (all listed in ADR-0019); technical-spec §2, §3, §4a P-01…P-14 (≈ 35 places); 17 of 39 tasks (How / Files); T-01, T-02 back to `To do` (`shared/`, `data/`, client and Playwright setup kept); NFR-012 (atomic concurrency, last-Admin guard: single-writer locking), NFR-015 (growth, DEC-54 principle); estimates re-forecast (DEC-57); Node 24 LTS install and every new npm package need approval | **Yes — reverses an approved engineering decision (DEC-54) → manager (DEC-58)**. No business behaviour change | **Approved** (DEC-59, 2026-12-14). ADR-0019 written; technical-spec v0.3 and tasks v0.3; T-01, T-02 back to `To do` and rebuilt |

## E. Task tracker (Phase 04)

Statuses per methodology §3.3. Details and evidence: `docs/04-implementation/implementation-notes.md`.

| Task | Milestone | Feature | Status | Commit |
|---|---|---|---|---|
| T-01 Runnable skeleton | M0 | — (all) | Done (rebuilt on Node, CR-03) | T-01 |
| T-02 Database, migrations, seed, builders | M0 | F-02, F-03 | Done (rebuilt on SQLite, CR-03) | T-02 |
| T-03 App shell, tokens, language, theme | M0 | F-06, F-07 | Done (Viewer-navigation E2E added with T-04) | |
| T-04 Sign in and sign out | M0 | F-01 | Done | |
| T-05 Server guard | M0 | F-01 | Done | |
| T-06 Users list and create user | M1 | F-01 | Done | T-06 |
| T-07 Edit name and role | M1 | F-01 | Done | |
| T-08 Deactivate and reactivate (last-Admin guard) | M1 | F-01 | Done | |
| T-09 Reset password | M1 | F-01 | Done | T-07…T-09 |
| T-10 Categories list and add | M2 | F-03 | Done | |
| T-11 Rename category | M2 | F-03 | Done | |
| T-12 Delete category only when never used | M2 | F-03 | Done | T-10…T-12 |
| T-13 Map screen, all active assets | M3 | F-04 | Done | |
| T-14 Summary card | M3 | F-04 | Done | |
| T-15 Asset details | M3 | F-02 | Done | |
| T-16 Register an asset | M3 | F-02 | Done | |
| T-17 Location picker, KSA only | M3 | F-04 | Done | |
| T-18 Archive an asset | M3 | F-02 | Done | |
| T-19 Nearby warning | M3 | F-04 | Done | |
| T-20 Edit an asset | M3 | F-02 | Done | |
| T-22 Asset list | M4 | F-02 | Done | |
| T-23 Search with Arabic folding | M4 | F-04 | Done | |
| T-24 Filters | M4 | F-04 | Done | |
| T-25 Map and list share the query | M4 | F-04 | Done | |
| T-26 Dashboard | M5 | F-05 | Done | |
| T-27 Dates DD/MM/YYYY | M6 | F-06 | Done | |
| T-21 Asset image | M3 | F-02 | **Not started** (needs approval: multipart + image library) | |
| T-28 States: loading, error, offline | M6 | F-07 | Done | |
| T-29 Responsive layout and browser matrix | M6 | F-07 | Done (matrix result in implementation-notes) | |
| T-30 Accessibility basics | M6 | F-07 | Done | |
| T-31 Logs | M6 | — | Done | |
| T-32 Security hardening | M6 | — | Done | |
| T-33 Text and language review | M6 | F-06 | Done | |
| T-34 Performance at 10,000 / 50,000 assets | M7 | — | Done (docs/05-testing/performance-*.md) | |
| T-35 Release package and run guide draft | M7 | — | Done (package verified on a clean folder) | |
| T-36 My location (COULD) | — | F-04 | Done | |
| T-37 Concurrent edits: StaleDialog | M3 | F-01…F-03 | Done | |
| T-39 Satellite basemap (Esri key) | — | F-04 | Code done, verified with a mocked provider; **waits for the real key** | |
