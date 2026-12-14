# Business Decision Log (DEC-xx)

> Official record of every business decision taken by the Business Owner (BO).
> A decision enters here **only** after the BO answers a `Q-xx`. Technical decisions are ADRs in `docs/adr/`.
> DEC-01…DEC-29: number = the `Q-xx` it answers. From DEC-30: sequential, the "From" column names the source (review, C-x, Q-xx). "vs. our rec." shows whether the BO took our recommendation.
> Evidence: `docs/01-business/bo-answers/2026-12-13-round-1.md` (DEC-01…19), `…/2026-12-13-round-2.md` (DEC-20…29), `…/2026-12-13-review-1.md` (DEC-30…40), `…/2026-12-13-review-2.md` (DEC-41, 42).
> Scope classes used by the BO: **Core** (approved MUST) · **Optional** (COULD, allowed) · **Future** (FE-xx) · **Needs study** (engineering study + BO approval).

## Round 1 — 2026-12-13

| ID | From | Topic | BO decision | vs. our rec. | Affects |
|---|---|---|---|---|---|
| DEC-01 | Q-01 | Accounts & sign-in | Option A: Admin creates and manages accounts and roles; sign-in with username + password. More than one Admin allowed. Admin can edit user data, change role, deactivate and reactivate accounts. No self-registration. AD / Nafath integration out of scope. | Accepted | FR-001, FR-004…FR-008 |
| DEC-02 | Q-02 | Viewer & dashboard | Viewer **can** see the Dashboard and all indicators, plus assets, map, search, filter. No editing. | — (question) | FR-003, FR-040…042 |
| DEC-03 | Q-03 | Asset fields | The 8 fields in the brief are final for this version. No city / district / responsible-party fields. | — (question) | FR-010 |
| DEC-04 | Q-04 | Asset number | Option A: generated automatically by the system; unique **including archived assets**; cannot be edited after creation. Format and generation method = engineering decision; category prefix not required. | Accepted | FR-017 |
| DEC-05 | Q-05 | Data language | Option A: UI in AR + EN; **category names required in both languages**; asset name and notes are single fields in the language the user chooses. | Accepted | FR-010, FR-020 |
| DEC-06 | Q-06 | Mandatory fields & image | Mandatory: name, category, status, location. Number + registration date generated automatically. Notes optional. Image: **Option B** — one optional image, JPG/PNG, max 5 MB; asset can be saved without an image; direct camera capture not required. | **Changed** (we recommended required image) | FR-010, FR-015 |
| DEC-07 | Q-07 | Registration date | Option A: set automatically at creation, never editable. | Accepted | FR-018 |
| DEC-08 | Q-08 | Calendar | Gregorian; display format DD/MM/YYYY; time zone Asia/Riyadh. | — (question) | FR-018, FR-051 |
| DEC-09 | Q-09 | Location | Point assets only. Picking the location on the map is mandatory. Location must be inside KSA borders; outside → rejected with the reason shown. GPS = optional enhancement; manual coordinates not required; user need not be on site. Lines/polygons out of scope. (BO: "Option B + KSA border check".) | **Changed** (we recommended map + GPS + coordinates) | FR-030 |
| DEC-10 | Q-10 | Nearby assets | Warning (Option A), same category only (Option A). Distance **≤ 10 m**; compared with **active** assets only; Admin may save anyway; no reason required; never blocked. | Accepted | FR-035 |
| DEC-11 | Q-11 | Status tracking | **Option A**: current status only (Good / Needs maintenance / Out of service). No status history in this version → Future Enhancement. | **Changed** (we recommended history) | FR-011, FR-014 |
| DEC-12 | Q-12 | Asset deletion | Option A — soft delete / archive. Data kept; excluded from list, map, search, filter and statistics. No screen to view or restore archived assets. "Out of service" ≠ archived. | Accepted | FR-012 |
| DEC-13 | Q-13 | Categories | Option A: a category linked to **any** asset (active or archived) cannot be deleted. Rename allowed, links kept. Seed/demo categories: light poles, trees, guide signs — not a fixed list; Admin adds new ones. | Accepted | FR-020…FR-024 |
| DEC-14 | Q-14 | Search & filter | Option A: search by asset number or name; filter by category, status, registration-date range; results apply to **both** list and map. Asset **list screen required**. Place/street search not required. | Accepted | FR-016, FR-034 |
| DEC-15 | Q-15 | Audit trail | **Option B** for the *business* audit trail (no change-history screen for Admin) → Future Enhancement. Technical / security / operational logs are still required; their design is an engineering decision. | **Changed** (we recommended audit trail) | NFR-008 |
| DEC-16 | Q-16 | Import / export | No import, no export. No real data to migrate. Suitable demo data may be used for development and testing. | — (question) | Scope, NFR-009 |
| DEC-17 | Q-17 | Default language | Option A: Arabic default; user can switch to English; choice remembered on the device. | Accepted | FR-050 |
| DEC-18 | Q-18 | Offline | Option A: online only. Offline + sync → Future Enhancement. | Accepted | FR-060 |
| DEC-19 | Q-19 | Hosting & maps | No production-hosting constraints; deliver a system that runs, can be tested and handed over. Maps: Option C (team chooses) — must cover KSA well, respect licences / terms / cost, prefer no paid service without real need; **any cost or subscription needs BO approval first**. Map library, provider and GIS architecture decided in Phase 03. | — (question) | NFR-004, ADRs |

### General BO guidance (round 1)
- Keep proposing alternatives that add business value, even beyond the brief.
- Proposals not approved for this version → `docs/01-business/future-enhancements.md`, not in scope.
- Any new question or decision goes back to the BO **before** it is approved.
- These answers are decisions per question — **not** the final approval of Phase 01 outputs.

**BO took 15 of 19 as recommended or answered directly; changed 4** (DEC-06 image, DEC-09 location methods, DEC-11 history, DEC-15 audit) — all towards a smaller v1 scope.

## Round 2 — 2026-12-13

| ID | From | Topic | BO decision | Class | vs. our rec. | Affects |
|---|---|---|---|---|---|---|
| DEC-20 | Q-20 | User account fields | Option A: username, full name, role, status (active / deactivated). Username unique **case-insensitive**; not editable after creation (v1). No email, no mobile. | Core | Accepted | FR-004, FR-005 |
| DEC-21 | Q-21 | Passwords | Admin sets the password at creation and can reset it when forgotten. No email/SMS recovery. Self-service password change **not** required; no forced change at first sign-in. Passwords are **case-sensitive**. Storage / protection / policy = engineering decision. Self-change + forced first change kept as a proposed security enhancement. | Core (+ Future FE-13) | **Changed** (we recommended self-change + forced first change) | FR-007 |
| DEC-22 | Q-22 | Last Admin & deactivation | Option A + clarifications: at least one active Admin at all times; an Admin **cannot deactivate their own account or change their own role**; Admin manages other users; user accounts are **never deleted**, only deactivated / reactivated; deactivated users cannot sign in. Open session of a deactivated user: blocked from the **first protected request** after deactivation, session ended, sent to sign-in. Same rule for **role changes** (new permissions from the first protected request). No real-time push required. | Core | Accepted (+ more rules) | FR-005, FR-006, FR-009 |
| DEC-23 | Q-23 | Nearby check triggers | Option A **+ category change**. Check runs on: create; location change; category change. Rules: ≤ 10 m; active assets of the same category only; the asset being edited is excluded; warning shown; Admin may save without a reason. | Core | Accepted (+ category change) | FR-035 |
| DEC-24 | Q-24 | Name uniqueness | Option A: Arabic category name unique; English category name unique case-insensitive; checked on add and rename. **Asset names may repeat** (the asset number identifies the asset). | Core | Accepted | FR-020, FR-022, FR-010 |
| DEC-25 | Q-25 | Search matching | Option A: partial match on number or name; English case-insensitive; Arabic letter variants (أ/إ/آ/ا, ة/ه, ى/ي) treated as equal; diacritics (تشكيل) taken into account in matching. Applies to search only — stored / displayed data unchanged. This tolerance is **not** applied to category-name uniqueness. | Core | Accepted | FR-034 |
| DEC-26 | Q-26 | GPS "my location" | Option A as **COULD** (optional): moves the map to the user's position; picking on the map stays available; user can adjust the point before saving; registration never depends on location permission; user need not be on site. May be deferred if time is short; must not block Design or core approval. | Optional | Accepted | FR-037 |
| DEC-27 | Q-27 | Dashboard drill-down | Valuable, but **Option B** for current scope (counts only). Drill-down → Future Enhancement. | Future (FE-14) | **Changed** | FR-043 (dropped) |
| DEC-28 | Q-28 | Concurrent edits | Data integrity must be handled; principle: **no user's change may be lost silently** because another user saved on stale data (Option B direction). The reject-and-reload mechanism is **not** an approved requirement yet: keep it as a decision needing engineering study — alternatives, cost, recommendation — then BO approval. | Needs study | Direction accepted, mechanism pending | NFR-012, ADR (Phase 03) |
| DEC-29 | Q-29 | Category deactivation | **Option B** for v1: no deactivation; rule kept — a category linked to any active or archived asset cannot be deleted. Deactivate / reactivate category → Future Enhancement. | Future (FE-15) | **Changed** | FR-023 |

### General BO guidance (round 2)
- Keep reviewing earlier decisions for their effect on the rest of the system.
- Proposals that improve UX, protect data integrity or support future growth are wanted, even if not implemented now.
- Keep a clear separation between: **core approved requirements · allowed optional improvements · future proposals · decisions needing study or extra approval.**
- Complete the review and final Phase 01 outputs; send any further questions that come up.

**Round 2: 6 accepted (some with extra rules), 1 direction accepted pending study, 3 changed to smaller scope.**

## Review 1 — 2026-12-13 (BO review of Phase 01 outputs)

| ID | From | Topic | BO decision | Class | Affects |
|---|---|---|---|---|---|
| DEC-30 | Review-1 | Asset name limit | Maximum **100** characters | Core | BR-08, FR-010, FR-011 |
| DEC-31 | Review-1 | Notes limit | Maximum **1,000** characters | Core | BR-08, FR-010, FR-011 |
| DEC-32 | Review-1 | Page load | Target **≤ 3 s** under the approved test conditions | Core | NFR-002 |
| DEC-33 | Review-1 | Search & filter | Target **≤ 2 s** under the approved test conditions | Core | NFR-014 |
| DEC-34 | Review-1 | Measurement conditions | Performance test conditions are defined and documented in the engineering study (Phase 03) | Core | NFR-002, NFR-014 |
| DEC-35 | Review-1 | Browsers | Latest stable versions of **Chrome, Edge, Safari, Firefox** | Core | NFR-007 |
| DEC-36 | Review-1 | Volume | 50 user accounts and 10,000 assets = **initial target, not the system maximum** | Core | NFR-001 |
| DEC-37 | Review-1 | Concurrency of users | No requirement that all users are connected at the same time | Core | NFR-001 |
| DEC-38 | Review-1 | Accessibility | Basics required: keyboard use, visible focus, color contrast, field labels, error messages, status not conveyed by color alone. No formal conformance certificate required. | Core | NFR-013, FR-032 |
| DEC-39 | C-1 | Diacritics in search | Confirmed: diacritics are **ignored** when matching («مُضيء» ↔ «مضيء») | Core | BR-16, FR-034 |
| DEC-40 | C-2 | Own password | Confirmed: an Admin resets passwords of **other** users only; a forgotten Admin password is reset by another Admin | Core | BR-03, FR-007 |

## Review 2 — 2026-12-13

| ID | From | Topic | BO decision | Class | vs. our rec. | Affects |
|---|---|---|---|---|---|---|
| DEC-41 | Q-30 | Field limits | Username 3–30 characters: Latin letters, digits, `.` `_` `-`. Full name ≤ 100 characters, any language. Category Arabic and English names ≤ 50 characters each. Empty or spaces-only values are rejected in **all** mandatory fields. | Core | Accepted | BR-05, BR-14, BR-19, FR-004, FR-005, FR-020, FR-022 |
| DEC-42 | Q-31 | Growth | Initial volume 50 accounts / 10,000 assets. The core architecture must scale to **250 accounts / 50,000 assets without redesign**. Not a maximum, and not 250 concurrent users. Mandatory performance targets (NFR-002, NFR-014) are measured at the **initial** volume; performance at the larger volume is **measured and documented** as a scalability check. No extra engineering complexity just for scalability. | Core | Accepted (+ clarifications) | NFR-001, NFR-015 |

## G2 — 2026-12-13 (BO review of Phase 02 design)

Source: `01-business/bo-answers/2026-12-13-g2-approval.md`.

| ID | From | Topic | BO decision | Class | vs. our rec. | Affects |
|---|---|---|---|---|---|---|
| DEC-43 | G2 review | Design approval | **G2 approved** (design v0.4). Phase 03 Engineering Planning may start, in parallel with the remaining visual review of the design. **No implementation before the Engineering Planning & Technical Specification is presented and explicitly approved.** | Core | — | Phase 02 → 03, G3 |
| DEC-44 | CR-01 | Category map icon | Good idea, recorded as a **Future Enhancement**; **not** in the current implementation scope | Enhancement | Not accepted for now (we recommended yes) | CR-01, DD-08, SCR-03, SCR-08 |
| DEC-45 | CR-02 | Several values in one filter | Good idea, recorded as a **Future Enhancement**; filter behaviour stays as in the approved spec (FR-034) | Enhancement | Not accepted for now (we recommended yes) | CR-02, DD-13, FR-034, SCR-03, SCR-04 |
| DEC-46 | G2 review | Prototype default | The **approved behaviour is the prototype default**; proposals can be viewed **separately** | Process | — | prototype, screens.md §1a |
| DEC-47 | G2 review | Design follow-ups | (1) finish checking the design against every approved requirement; (2) keep base design and proposals clearly apart in documents and review reports; (3) map sources, licences, cost and alternatives studied in Engineering Planning; (4) keep developing `geo-ui-house-style` as a skill independent of GeoAssets; (5) explain how the skill's effect on design quality, time and tokens is checked; (6) record time spent on design, reviews and changes | Process | — | Phase 03 inputs, methodology §6, ai-log |

## G3 review 1 — 2026-12-14 (BO review of Engineering Planning v0.1)

Source: `01-business/bo-answers/2026-12-14-g3-review-1.md`.

| ID | From | Topic | BO decision | Class | vs. our rec. | Affects |
|---|---|---|---|---|---|---|
| DEC-48 | ADR-0010 / NFR-012 | Concurrent edits | **Optimistic concurrency control** approved: a second save on changed data is refused with a clear message; the user's input is kept; the latest data can be reviewed and the edit retried; check and update must be **atomic**; concurrency cases covered by tests | Core | Accepted | NFR-012 (now Core, AC1–AC4), ADR-0010, T-37 |
| DEC-49 | Q-32 | Trim spaces | Remove spaces at the **start and end** of names before validation, saving and duplicate check; keep inner spaces; **never** applied to passwords | Core | Accepted | BR-17, FR-004, FR-005, FR-010, FR-011, FR-020, FR-022 |
| DEC-50 | Q-33 | Image metadata | Remove hidden image data, especially **location and device**; keep the image **orientation** and adequate quality | Core | Accepted | BR-10, FR-015, ADR-0009 |
| DEC-51 | R-1 | Safari test | A Mac or iPhone will be sought for the final test; if none, use WebKit and **record that real Safari was not tested** — WebKit passing is not evidence for Safari | Process | — | NFR-007, test report |
| DEC-52 | G3 review 1 | Planning follow-ups | (1) engineering detail for **every task** (how, not only what), referencing ADRs / shared specs, no code; (2) improve `tech-planner` and `readiness-check` to check task-level engineering completeness; (3) study Fastify vs .NET considering team skills, company technologies and maintenance; (4) add Oracle to the database study + impact of a future DB change; (5) **resolve Esri World Imagery licence terms** — earlier use or no API key is not proof of permission; (6) nearby check: bounding box from latitude and distance, final check with haversine; tests at 9.9 / 10 / 10.1 m in different directions; (7) DB ↔ file consistency and concurrency details; (8) revise estimates, dependencies and critical path; separate build dependencies from test dependencies; estimate the whole remaining cycle (implementation, QA, bug fixing and retest, release); (9) keep measuring the value of skills, automation and reviews, their reuse, and the size of re-read context. **G3 not approved yet; no implementation before explicit approval.** | Process | — | technical-spec, tasks, ADR-0003/0004/0005/0009/0012, skills, ai-log |

## G3 approval — 2026-12-14 (BO review of Engineering Planning v0.2)
Source: `01-business/bo-answers/2026-12-14-g3-approval.md`

| DEC | From | Topic | Decision | Class | Status | Affects |
|---|---|---|---|---|---|---|
| DEC-53 | G3 review 2 | Gate G3 | **Engineering Planning approved (G3). Implementation may start** under technical-spec v0.2, tasks v0.2 and ADR-0001…0018 | Process | Accepted | All ADRs → accepted; Phase 04 |
| DEC-54 | G3 review 2 | Technology | ASP.NET Core + SQL Server approved; no further change asked. Choice principle: the best fit for the project (team skills, maintenance, **growth**, cost), not a technology imposed because the company uses it. The company uses several databases (Oracle, SQL Server, others). The "≈ 1 day to change the database provider" figure is an **unproven first estimate**, not a tested capability | Engineering | Accepted | ADR-0016, ADR-0017 (acceptance notes) |
| DEC-55 | ADR-0005 | Satellite basemap | Esri ArcGIS Location Platform **free tier** approved, as proposed (key, attribution, fallback). **No pay-as-you-go and no paid service without prior approval** | Core (cost rule) | Accepted | ADR-0005, T-39 (now core), NFR-010 |
| DEC-56 | Option P | Parallel agents | Allowed **selectively** for independent tasks, after checking real dependencies, the critical path and **shared files**; keep architecture and specs consistent. Measure the value: time, tokens / cost, quality, conflicts and rework, review and merge effort. Choose sequential or parallel per task group | Process | Accepted | tasks.md, ai-log |
| DEC-57 | G3 review 2 | Estimates | Start on the current plan; **checkpoint after M0 and M1** with measured time and a re-forecast. Document speed is not evidence of build speed. **No quality gate may be skipped** to meet the target | Process | Accepted | tasks.md §Estimates |
| DEC-58 | G3 review 2 | Implementation rules | Build to the specs and check conformance. An engineering change found during the build → documented with reason and impact on tasks, tests and outputs; a substantial change to business scope or to an approved engineering decision → back to the right approval. Full traceability F ↔ T ↔ FR ↔ TC ↔ bug ↔ fix ↔ retest ↔ release. No task or feature Done without evidence; no bug closed before a passing retest and a check of related functions. Keep measuring skills, task-level specs, context management and parallel execution; at the end report what worked, what needs work and what is reusable | Process | Accepted | developer, qa-tester, methodology, ai-log |

## Change request CR-03 — 2026-12-14
Source: the manager's approval, relayed by the user in chat on 2026-12-14. The manager's written message is not on file.

| DEC | From | Topic | Decision | Class | Status | Affects |
|---|---|---|---|---|---|---|
| DEC-59 | CR-03 | Back-end stack | **Back end moves from ASP.NET Core + SQL Server to Node.js (Fastify, TypeScript) + SQLite.** Reason: the team is experimenting. Replaces the technology part of DEC-54. No business behaviour changes | Engineering | Accepted | ADR-0019 (supersedes 0016, 0017); technical-spec v0.3; tasks v0.3; T-01, T-02 rebuilt |
