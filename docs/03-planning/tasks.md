# GeoAssets — Implementation Tasks

| | |
|---|---|
| Version | 0.1 — for the Engineering Planning review (G3) |
| Date | 2026-12-13 |
| Inputs | approved-business-spec v1.2 · design v1.0.1 (G2) · ADR-0001…0015 · technical-spec.md |
| Skill | `tech-planner` |

**Rules.** Each task is a vertical slice (UI + API + data + tests) that runs on its own. Done = its AC tests pass,
the whole suite is green, commit message starts with `T-xx`, traceability matrix updated (methodology §3.3).
**Sizes / estimates:** XS ≤ 0.5 h · S ≤ 1 h · M ≤ 2 h (nothing larger). Estimates are AI-assisted working time
including tests and self-review; the actual time per task is measured from the session transcript
(`scripts/measure-session.js`) and compared at G4.
Out of scope, not planned: CR-01, CR-02 (Future Enhancements, DEC-44/45) and every other FE in the spec.

## Order and dependencies

```
M0 Foundation      T-01 → T-02 → T-03 → T-04 → T-05
M1 Users           T-06 → T-07 → T-08 → T-09                    (after T-05)
M2 Categories      T-10 → T-11 → T-12                           (after T-05)
M3 Assets core     T-13 → T-14 → T-15 → T-16 → T-17 → T-18      (after T-10)
                   T-19 → T-20 → T-21                           (after T-16)
M4 Find            T-22 → T-23 → T-24 → T-25                    (after T-13)
M5 Dashboard       T-26                                         (after T-13)
M6 Cross-cutting   T-27 … T-33                                  (after the screens they touch)
M7 Measure + ship  T-34 → T-35                                  (after everything above)
Optional / pending T-36 (COULD) · T-37 (needs BO: NFR-012) · T-38 (needs BO: satellite)
```
Critical path: T-01…T-05 → T-10 → T-13…T-18 → T-22…T-25 → T-34 → T-35.

## Tasks

### M0 — Foundation

### T-01 — Create the runnable project skeleton   Size: M (1.5 h)   Feature: — (all)   NFRs: NFR-011   ADR: 0001–0003, 0013, 0014
One repo app: React + Vite front end, Fastify API, shared `rules` module; scripts `dev`, `build`, `start`, `check`
(types + lint + unit), `test:e2e`. Health route `/api/health`.
Verification: `npm run check` green; `npm run build && npm start` serves the SPA and `/api/health` = 200; one Playwright smoke test opens the page.
Depends on: G3 approval · Files: `package.json`, `src/client/*`, `src/server/*`, `src/shared/*`, configs

### T-02 — Database, migrations and demo seed   Size: M (2 h)   Feature: F-02, F-03   FRs: FR-024   NFRs: NFR-009, NFR-001   AC: FR-024 AC1   ADR: 0004, 0008
Tables: users, sessions, categories, assets, counters (+ `version` columns if ADR-0010 is approved); migrations run at
start; `npm run seed` = 3 demo categories (AR + EN), demo Admin/Viewer accounts, realistic KSA sample assets;
`--assets N` for 10,000 / 50,000.
Verification: unit test — fresh DB has the 3 categories in AR + EN; seed 10,000 runs < 60 s; migrations idempotent.
Depends on: T-01 · Files: `src/server/db/*`, `scripts/seed.ts`

### T-03 — App shell, design tokens, language and theme   Size: M (2 h)   Feature: F-06, F-07   FRs: FR-050, FR-002, FR-003   NFRs: NFR-005   AC: FR-050 AC1–AC3, FR-003 AC2   Rules: BR-18
Design-system CSS (tokens, light/dark, logical properties); SCR-02 shell (top bar, mobile bottom bar, drawer for the
map screen); `ar`/`en` dictionaries + `t()`; `lang`/`dir` switch remembered on the device; nav entries by role.
Verification: E2E — first visit Arabic RTL; switch to English → LTR, labels change; reload keeps English; Viewer nav has no Categories / Users.
Depends on: T-01 · Files: `src/client/styles/*`, `src/client/shell/*`, `src/client/i18n/*`

### T-04 — Sign in and sign out   Size: M (2 h)   Feature: F-01   FRs: FR-001, FR-007 (AC3), FR-008   AC: FR-001 AC1–AC5, FR-007 AC3, FR-008 AC1   Rules: BR-05   ADR: 0007
SCR-01 incl. password show/hide and "signing in" busy state (design-verification D-06); username any case, password
exact; one generic error; throttling; session cookie; sign-out; no forgot-password / register links.
Verification: API + E2E tests per AC; throttling test (11th attempt refused with the same message).
Depends on: T-02, T-03 · Files: `src/server/auth/*`, `src/client/screens/SignIn.tsx`

### T-05 — Server guard: current user, role and status on every request   Size: M (1.5 h)   Feature: F-01   FRs: FR-003, FR-005 (AC2), FR-006 (AC2)   AC: FR-003 AC3–AC4, FR-005 AC2, FR-006 AC2   Rules: BR-01, BR-02   NFRs: NFR-003
`requireUser(role)` on every protected route, reading the session and the **current** user row; deactivated → session
deleted, 401 → sign-in page; Viewer → 403 on any change; no-permission page for management addresses.
Verification: permission matrix test — every API route × {anonymous, Viewer, Admin, deactivated} gives the expected status; role change applies on the next request.
Depends on: T-04 · Files: `src/server/auth/guard.ts`, route registry, `tests/api/permissions.test.ts`

### M1 — Users (F-01)

### T-06 — Users list and create user   Size: M (2 h)   Feature: F-01   FRs: FR-004, FR-002   AC: FR-004 AC1–AC6, FR-002 AC1 (users part)   Rules: BR-05, BR-19
SCR-09 list + create dialog (username, full name, role, password per ADR-0007 policy); field errors with red border,
`aria-describedby` and focus on the first invalid field (design-verification D-09).
Verification: API + E2E per AC (boundaries 2/3/30/31, `Ali` vs `ali`, 100/101 name, spaces-only, no email/mobile field).
Depends on: T-05 · Files: `src/server/users/*`, `src/client/screens/Users.tsx`

### T-07 — Edit another user's full name and role   Size: S (1 h)   Feature: F-01   FRs: FR-005   AC: FR-005 AC1, AC3–AC5   Rules: BR-03, BR-05, BR-19
Verification: API + E2E — username not editable; own role change refused in UI and API; 101-char name refused, old value kept.
Depends on: T-06 · Files: users module

### T-08 — Deactivate and reactivate users   Size: M (1.5 h)   Feature: F-01   FRs: FR-006, FR-009   AC: FR-006 AC1, AC3–AC5, FR-009 AC1   Rules: BR-02, BR-03, BR-04
Verification: API + E2E — deactivated cannot sign in; reactivated signs in with the old password; own account refused; last active Admin refused with reason; no delete route exists (API returns 404/405 for DELETE).
Depends on: T-06 · Files: users module

### T-09 — Reset another user's password   Size: S (1 h)   Feature: F-01   FRs: FR-007   AC: FR-007 AC1, AC2, AC4   Rules: BR-03, BR-05
Verification: old password fails, new works; own reset refused (UI + API); no self-change UI.
Depends on: T-06 · Files: users module

### M2 — Categories (F-03)

### T-10 — Categories list and add category   Size: M (1.5 h)   Feature: F-03   FRs: FR-020, FR-024, FR-002   AC: FR-020 AC1–AC6, FR-024 AC1   Rules: BR-14, BR-19
SCR-08 list (AR, EN, active-asset count) + add dialog; uniqueness: Arabic exact, English case-insensitive, no search folding.
Verification: API + E2E per AC (أ vs ا accepted, `Trees`/`trees` refused, 50/51 chars, spaces-only).
Depends on: T-05 · Files: `src/server/categories/*`, `src/client/screens/Categories.tsx`

### T-11 — Rename category   Size: S (1 h)   Feature: F-03   FRs: FR-022   AC: FR-022 AC1–AC4   Rules: BR-14, BR-19
Verification: assets show the new name in both languages; own case change accepted; other category's name refused.
Depends on: T-10, T-13 (for AC1 with assets) · Files: categories module

### T-12 — Delete category only when never used   Size: S (1 h)   Feature: F-03   FRs: FR-023   AC: FR-023 AC1–AC2   Rules: BR-15
Verification: category with an active or archived asset → refused with reason; unused → removed after confirm.
Depends on: T-10, T-18 (archived case) · Files: categories module

### M3 — Assets core (F-02, F-04)

### T-13 — Map screen with all active assets   Size: M (2 h)   Feature: F-04   FRs: FR-031, FR-032   NFRs: NFR-006   AC: FR-031 AC1, AC3, FR-032 AC1–AC2, FR-003 AC1   Rules: BR-09, BR-12   ADR: 0005, 0012
SCR-03 canvas page (geo-ui-house-style): MapLibre, streets basemap (OpenFreeMap) + dark streets + "no basemap"
with retry; free-area padding; KSA home view; clusters with per-status counts in the accessible label
(design-verification D-02); status shapes; legend; empty state. Satellite only after T-38.
Verification: API — archived never returned; E2E (as Admin and as Viewer) — markers = active count, legend present, cluster label lists status counts, empty DB shows KSA + empty message.
Depends on: T-05, T-10 · Files: `src/client/map/*`, `src/server/assets/query.ts`

### T-14 — Select an asset: summary card   Size: S (1 h)   Feature: F-04   FRs: FR-033   AC: FR-033 AC1–AC2   Rules: BR-01
Verification: E2E — card shows number, name, category, status, image; Admin sees Edit/Delete, Viewer does not.
Depends on: T-13 · Files: map screen

### T-15 — Asset details screen   Size: S (1 h)   Feature: F-02   FRs: FR-013   AC: FR-013 AC1–AC2   Rules: BR-12, BR-17
SCR-05: all 8 fields, empty image / notes shown as empty, image never wider than the screen (D-10), "Show on map".
Verification: E2E per AC at 390 px and 1280 px; archived asset address → not found.
Depends on: T-13 · Files: `src/client/screens/AssetDetails.tsx`

### T-16 — Register an asset (form, number, date)   Size: M (2 h)   Feature: F-02   FRs: FR-010, FR-014, FR-017, FR-018, FR-021   AC: FR-010 AC1–AC6, FR-014 AC1–AC2, FR-017 AC1–AC2, FR-018 AC1, FR-021 AC1   Rules: BR-06, BR-07, BR-08, BR-09, BR-17, BR-19   ADR: 0008, 0015
SCR-06 create: name, category, status (3 values), notes, location (from T-17); number `A-000001…` and Riyadh date
set by the server; client-sent number / date ignored.
Verification: API + E2E per AC; mocked clock 23:59 / 00:01 Riyadh; invalid status rejected by API; number unique across archived.
Depends on: T-13 · Files: `src/server/assets/*`, `src/client/screens/AssetForm.tsx`

### T-17 — Pick the location on the map, inside KSA only   Size: M (2 h)   Feature: F-04   FRs: FR-030, FR-036   AC: FR-030 AC1–AC3, FR-036 AC1–AC3   Rules: BR-11   ADR: 0006
Picker map in SCR-06: click / drag **and** keyboard (crosshair at the centre + "Set location here" button —
design-verification D-03); existing assets in one neutral style (D-02); border check in UI and API with the ADR-0006
test points.
Verification: API — outside point rejected; unit — 10 fixed border points give the expected result; E2E — keyboard-only pick works; no point → cannot save.
Depends on: T-16 · Files: `src/client/map/Picker.tsx`, `src/server/geo/ksa.ts`, `data/ksa-adm0.geojson`

### T-18 — Archive (delete) an asset   Size: S (1 h)   Feature: F-02   FRs: FR-012   AC: FR-012 AC1–AC4   Rules: BR-06, BR-12
Verification: confirm/cancel; archived gone from list, map, search, filters, dashboard; number not reused; archived not reachable by address or API.
Depends on: T-16 · Files: assets module

### T-19 — Nearby-asset warning   Size: M (1.5 h)   Feature: F-04   FRs: FR-035   AC: FR-035 AC1–AC5   Rules: BR-12, BR-13   ADR: 0004
Server check (bbox + haversine ≤ 10 m, same category, active, excluding self) on create / location change / category
change; dialog lists number, name, distance and a "View" link per asset (D-05); save anyway / cancel keeps input.
Verification: unit — 9.9 m warns, 10.1 m not; API + E2E per AC incl. "edit without location/category change → no check".
Depends on: T-17 · Files: `src/server/assets/nearby.ts`, form dialog

### T-20 — Edit an asset   Size: M (1.5 h)   Feature: F-02   FRs: FR-011   AC: FR-011 AC1–AC4   Rules: BR-06, BR-07, BR-08, BR-09, BR-11, BR-13, BR-19
SCR-06 edit; number and date read-only and ignored by the API; invalid values refused and old values kept.
Verification: API + E2E per AC; status change keeps only the new value.
Depends on: T-17, T-19 · Files: assets module

### T-21 — Asset image: add, replace, remove   Size: M (1.5 h)   Feature: F-02   FRs: FR-015   AC: FR-015 AC1–AC4   Rules: BR-10   ADR: 0009
Upload with signature check and 5 MB limit (5,242,880 bytes); "Replace" and "Remove" controls (D-11); refused
replacement keeps the old image.
Verification: API — renamed `.txt`→`.jpg` refused; 5,242,880 bytes accepted, +1 refused; E2E — replace / remove.
Depends on: T-20 · Files: `src/server/images/*`, form

### M4 — Find (F-02, F-04)

### T-22 — Asset list screen with paging   Size: M (1.5 h)   Feature: F-02   FRs: FR-016   AC: FR-016 AC1–AC4   Rules: BR-12
SCR-04 table (cards on phones), 50 rows per page, row → details / show on map, empty state.
Verification: E2E per AC with 10,000 seeded assets.
Depends on: T-13 · Files: `src/client/screens/AssetList.tsx`, query module

### T-23 — Search by number or name with Arabic folding   Size: M (1.5 h)   Feature: F-04   FRs: FR-034   AC: FR-034 AC1–AC4, AC7, AC8   Rules: BR-16   ADR: 0012
Shared `fold()`; `search_key` maintained on every save; same results on list and map; "Clear all filters" shown as soon
as there is search text (D-12).
Verification: unit — fold table (أ/إ/آ/ا, ة/ه, ى/ي, diacritics, tatweel, case); API + E2E per AC.
Depends on: T-22 · Files: `src/shared/fold.ts`, query module

### T-24 — Filters: category, status, registration-date range   Size: M (2 h)   Feature: F-04   FRs: FR-034   AC: FR-034 AC5–AC6   Rules: BR-07, BR-12
Accordion filter panel (one value per filter, FR-034 as approved), KPI tiles toggle the status filter; list, map and
tiles from one query; invalid range → not applied + message.
Verification: API + E2E per AC; list count = map points = tile total for 5 filter combinations.
Depends on: T-23, T-27 · Files: filter panel, query module

### T-25 — Map ↔ list keep the same search and filters   Size: S (0.5 h)   Feature: F-04   FRs: FR-034   AC: FR-034 AC1, AC5 (both views)   ADR: 0012
Verification: E2E — set filters on the map, switch to list, same results and count; back again.
Depends on: T-24 · Files: shared filter context

### M5 — Dashboard (F-05)

### T-26 — Dashboard counts   Size: M (1.5 h)   Feature: F-05   FRs: FR-040, FR-041, FR-042   AC: FR-040 AC1–AC2, FR-041 AC1–AC2, FR-042 AC1–AC2   Rules: BR-09, BR-12
SCR-07 KPI tiles, status donut, per-category bars with exact numbers (category names in the user's language).
Verification: API — counts exclude archived, sums equal the total, zero categories shown; E2E after a status change and an archive.
Depends on: T-13, T-18 · Files: `src/server/dashboard.ts`, `src/client/screens/Dashboard.tsx`

### M6 — Cross-cutting

### T-27 — Dates: DD/MM/YYYY everywhere and the date input   Size: M (1.5 h)   Feature: F-06   FRs: FR-051, FR-018   AC: FR-051 AC1, FR-018 AC2   Rules: BR-07   ADR: 0015
`formatDate()` and the DD/MM/YYYY text field with a keyboard-accessible calendar (design-verification FR-051 finding).
Verification: unit + E2E — every date on every screen in AR and EN matches `\d{2}/\d{2}/\d{4}`; keyboard-only date entry.
Depends on: T-03 · Files: `src/client/components/DateField.tsx`, `src/shared/dates.ts`

### T-28 — Loading, error and offline states on every screen   Size: M (1.5 h)   Feature: F-07   FRs: FR-060   AC: FR-060 AC3   Rules: —
Loading skeletons, "Could not load … Try again", server error with the form kept, offline banner on every screen
incl. sign-in (design-verification D-04, D-07).
Verification: E2E with the network cut and with a forced 500: message shown, form input kept.
Depends on: T-13…T-26 · Files: `src/client/api.ts`, shared components

### T-29 — Responsive layout and browser matrix   Size: M (1.5 h)   Feature: F-07   FRs: FR-060   NFRs: NFR-007   AC: FR-060 AC1–AC2
Verification: E2E suite at 390 × 844 and 1440 × 900 on Chromium, Firefox, WebKit + Chrome and Edge channels: no horizontal scroll on any screen; map and panel side by side on desktop.
Depends on: T-28 · Files: CSS, Playwright projects

### T-30 — Accessibility basics   Size: M (1.5 h)   Feature: F-07   FRs: FR-032   NFRs: NFR-013   AC: FR-032 AC2
axe check per screen; keyboard path tests (sign in, filter, pick location, save, dialogs); visible focus; labels.
Verification: axe — 0 serious / critical issues per screen; keyboard E2E pass.
Depends on: T-29 · Files: tests, components

### T-31 — Logs   Size: S (1 h)   Feature: —   NFRs: NFR-008   ADR: 0011
Verification: test — sign-in failure, refused permission and user changes are logged; log lines contain no password, cookie or session id.
Depends on: T-05 · Files: `src/server/logging.ts`

### T-32 — Security hardening   Size: S (1 h)   Feature: —   NFRs: NFR-003, NFR-004   ADR: 0007, 0009
Security headers (CSP allowing the map sources only), JSON-only API, cookie flags, upload limits, `npm audit` clean of high/critical.
Verification: API tests on headers and content-type refusal; `npm audit --audit-level=high` = 0.
Depends on: T-21 · Files: server bootstrap

### T-33 — Text and language review   Size: S (1 h)   Feature: F-06   FRs: FR-050   AC: FR-050 AC2, AC4   Rules: BR-17
Every message from the screen spec present in AR and EN (dictionary type check), names / notes never translated.
Verification: unit — `ar` and `en` have the same keys; E2E — switch language on each screen, asset name unchanged.
Depends on: T-26 · Files: dictionaries

### M7 — Measure and ship

### T-34 — Performance measurement at 10,000 and 50,000 assets   Size: M (2 h)   Feature: —   NFRs: NFR-001, NFR-002, NFR-014, NFR-015   AC: FR-016 AC2, FR-031 AC2   ADR: 0012, 0013
Script for the conditions in technical-spec §8; results table at 10,000 (must meet ≤ 3 s / ≤ 2 s) and at 50,000 (documented).
Verification: the script's report committed to `docs/05-testing/` (Phase 05 uses it as evidence).
Depends on: T-29 · Files: `tests/perf/*`

### T-35 — Release package and run guide draft   Size: S (1 h)   Feature: —   NFRs: NFR-011   ADR: 0014
Build zip, first-Admin setup command, run guide draft (tested on a clean folder).
Verification: from the zip on a clean folder: install, migrate, seed, start, sign in — recorded.
Depends on: T-34 · Files: `scripts/package.*`, `docs/06-release/run-guide.md`

### Optional / waiting for a BO decision

### T-36 — "My location" button (COULD)   Size: S (1 h)   Feature: F-04   FRs: FR-037   AC: FR-037 AC1–AC3
Verification: E2E with granted and denied geolocation (Playwright permissions).
Depends on: T-17 · Last task; may be dropped without affecting completion (DEC-26).

### T-37 — Concurrent edits: version check   Size: S (1.5 h)   Feature: F-01, F-02, F-03   NFRs: NFR-012   ADR: 0010
**Only if the BO approves ADR-0010.** Version column checks on asset, category and user updates and on archive.
Verification: API — two sessions edit the same record, the second save is refused with the agreed message, nothing lost; E2E for the asset form.
Depends on: T-20, T-11, T-07

### T-38 — Satellite basemap through the approved provider   Size: S (1 h)   Feature: F-04   NFRs: NFR-006, NFR-010   ADR: 0005
**Only if the BO approves the satellite option in ADR-0005.** Key from environment variable, usage alert set up,
satellite as default per DD-11; otherwise streets stays the default.
Verification: E2E with a key: satellite tiles load, attribution shown; without a key the gallery hides satellite.
Depends on: T-13

## Totals
| Milestone | Tasks | Estimate |
|---|---|---|
| M0 Foundation | 5 | 9.0 h |
| M1 Users | 4 | 5.5 h |
| M2 Categories | 3 | 3.5 h |
| M3 Assets core | 9 | 13.5 h |
| M4 Find | 4 | 5.5 h |
| M5 Dashboard | 1 | 1.5 h |
| M6 Cross-cutting | 7 | 9.0 h |
| M7 Measure + ship | 2 | 3.0 h |
| **Core total** | **35** | **≈ 50.5 h** |
| Optional / pending | 3 | 3.5 h |
