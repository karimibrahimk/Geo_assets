# Business Decision Log (DEC-xx)

> Official record of every business decision taken by the Business Owner (BO).
> A decision enters here **only** after the BO answers a `Q-xx`. Technical decisions are ADRs in `docs/adr/`.
> `DEC-xx` number = the `Q-xx` it answers. "vs. our rec." shows whether the BO took our recommendation.
> Evidence: `docs/01-business/bo-answers/2026-12-13-round-1.md`.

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
