# GeoAssets — Implementation Tasks

| | |
|---|---|
| Version | 0.3: CR-03 (DEC-59), back end Node.js + SQLite. v0.2 was approved at G3 (DEC-53) |
| Date | 2026-12-14 |
| Inputs | approved-business-spec v1.3 · design v1.0.1 (G2) · ADR-0001…0018 · technical-spec v0.2 (patterns P-01…P-14) · G3 review 1 (DEC-48…52) |
| Skill | `tech-planner` v2 (task-level engineering checklist) |

**What changed in v0.3 (CR-03, DEC-59):** the tasks, their scope, AC and order are unchanged. Where a **How** or **Files** line names a .NET or SQL Server element, the ADR-0019 table gives what is built instead (for example `Endpoints/*.cs` → `src/server/routes/*.ts`, xUnit → Vitest). T-01 and T-02 were built on .NET and are rebuilt. "`dotnet test` green" in the Done rule now reads "`npm run check` green".

**What changed from v0.1 (DEC-52):**
- Every task now has a **How** line that names the patterns and ADRs it follows, plus the details specific to that task.
- Dependencies are split into **Build** (code that must exist first) and **Test** (what its tests need).
- Estimates are re-based on measured AI throughput (§Estimates).
- T-37 is core (DEC-48).
- T-39 is new: a keyed satellite basemap, only if the BO approves ADR-0005.

**Rules.**
- Each task is a vertical slice (UI + API + data + tests) that runs on its own.
- **Done** means:
  - its AC tests pass;
  - `dotnet test`, `npm run check` and the E2E tests of the screens it touches are green;
  - the commit message starts with `T-xx`;
  - the traceability matrix is updated (methodology §3.3).
- During implementation, E2E runs on **Chromium** for speed. The full browser matrix runs in T-29 and again in Phase 05. No test is dropped; only *when* it runs changes.

**Out of scope, not planned:** CR-01 and CR-02 (Future Enhancements, DEC-44/45), and every other FE.

**Task header:** `Size (estimate) · Feature · FRs · AC · Rules · ADR · Patterns`.
**Body:** **How** (engineering) · **Verification** · **Build deps** · **Test deps** · **Files**.
**Test deps** are met with **test-data builders (P-13)**, not with other features' screens, unless a screen is named.

## Order, dependencies and critical path

```
M0 Foundation    T-01 → T-02 → T-03 → T-04 → T-05
                 (after T-05, the milestones below share only T-02's schema and T-05's guard)
M1 Users         T-06 → T-07, T-08, T-09
M2 Categories    T-10 → T-11, T-12
M3 Assets core   T-13 → T-14, T-15 ;  T-16 → T-17 → T-19 → T-20 → T-21 → T-37 ; T-16 → T-18
M4 Find          T-22 → T-23 → T-24 → T-25            (build: after T-13; data from builders)
M5 Dashboard     T-26                                 (build: after T-05; data from builders)
M6 Cross-cutting T-27 (after T-03) · T-31 (after T-05) · T-28 → T-29 → T-30 (after the screens) · T-32, T-33
M7 Measure+ship  T-34 → T-35
Approved          T-39 (DEC-55; needs the key) · Optional T-36 (COULD, last)
```

**What changed in the dependencies.** Test data now comes from builders, so several v0.1 edges were only *test* needs and are gone:
- T-11 no longer waits for T-13;
- T-12 no longer waits for T-18;
- T-22 to T-26 no longer wait for the asset form.

**Critical path (build):**
T-01 → T-02 → T-03 → T-04 → T-05 → T-13 → T-16 → T-17 → T-19 → T-20 → T-21 → T-37 → T-28 → T-29 → T-30 → T-34 → T-35.
- It totals **7.5 h** of the 13.5 h core.
- With one agent, the work is sequential anyway. The path matters when work runs in parallel (§Estimates, option P).

**Map of build and test dependencies:**

| Task | Build deps | Test deps (beyond builders) |
|---|---|---|
| T-11 | T-10 | T-15 (E2E: asset details show the new name) |
| T-12 | T-10 | — (archived asset from a builder) |
| T-14, T-15 | T-13 | — |
| T-18 | T-16 | T-22 (E2E: gone from the list) |
| T-22 … T-25 | T-13 | — (10,000 assets from `seed`) |
| T-26 | T-05 | — |
| T-28 | — (P-09 is used from T-04 on) | the screens it checks: T-04, T-06, T-10, T-13, T-16, T-22, T-26 |
| T-29, T-30 | — | all screens |
| T-34 | T-02 seed | T-13, T-22, T-24 |

## Tasks

### M0 — Foundation

### T-01 — Create the runnable project skeleton   Size: L (40 min)   Feature: — (all)   NFRs: NFR-011   ADR: 0001, 0002, 0013, 0014, 0016   Patterns: P-01, P-08, P-12, P-14
**How:**
- **Prerequisite.** Install the .NET 10 SDK, with the user's OK (Ask first, tech spec §13).
- **Server project and logging:**
  - one `GeoAssets.Api` project (minimal APIs);
  - Serilog set up (P-12);
  - the global `IExceptionHandler` returns ProblemDetails with `code` + `traceId` (P-08).
- **Front end:** Vite React-TS app in `src/client`:
  - it builds into `wwwroot`;
  - the dev proxy forwards `/api`.
- **Shared rules:** `shared/rules.json`, loaded by both sides, with a parity test on each side (P-14).
- **Tests and route:**
  - xUnit project with the `WebApplicationFactory` fixture and the LocalDB-per-class database (P-13);
  - Playwright config.
  - Route: `GET /api/health`.
**Verification:**
- `dotnet test` and `npm run check` are green.
- `npm run build && dotnet run` serves the SPA, and `/api/health` returns 200.
- A forced exception returns a ProblemDetails with a `traceId` and no stack.
- One Playwright smoke test passes.
**Build deps:** G3 approval · **Test deps:** — · **Files:** `src/GeoAssets.Api/*`, `src/client/*`, `shared/rules.json`, `tests/*`, configs

### T-02 — Database, migrations, seed and test builders   Size: L (40 min)   Feature: F-02, F-03   FRs: FR-024   NFRs: NFR-009, NFR-001   AC: FR-024 AC1   ADR: 0008, 0014, 0017   Patterns: P-03, P-06, P-13
**How:**
- **Schema** in `Data/`, exactly as tech spec §3:
  - `…Key` columns and their unique indexes;
  - the binary collation on `NameAr`;
  - the CHECK constraints;
  - the FK with NO ACTION;
  - the `AssetNumberSeq` sequence;
  - `Version` tokens;
  - `decimal(10,7)` coordinates;
  - the indexes;
  - compatibility level 150.
- **Migrations:** the first migration. `GeoAssets migrate` applies them, and the app refuses to start while migrations are pending (ADR-0014).
- **Seed:** `GeoAssets seed [--assets N]`:
  - 3 demo categories (AR + EN, FR-024);
  - demo Admin and Viewer accounts, with generated passwords printed once;
  - KSA sample points, generated inside the border polygon.
- **Test builders:** `Given.*` for the tests (P-13), plus the test-only seeding endpoint (Testing environment only).
**Verification:**
- A fresh database has the 3 categories in AR + EN.
- `seed --assets 10000` finishes in under 60 s.
- `migrate` twice = no change.
- Unique, FK and CHECK violations raise the expected SQL errors (2601, 547, 547).
**Build deps:** T-01 · **Test deps:** — · **Files:** `Data/*`, `Cli/*`, `tests/…/Builders/*`

### T-03 — App shell, design tokens, language and theme   Size: M (25 min)   Feature: F-06, F-07   FRs: FR-050, FR-002, FR-003   NFRs: NFR-005   AC: FR-050 AC1–AC3, FR-003 AC2   Rules: BR-18   ADR: 0002, 0015
**How:**
- **Styles:** port the approved prototype CSS (tokens, light and dark, logical properties) into `styles/`. No new look.
- **SCR-02 shell:**
  - top bar;
  - bottom bar on mobile;
  - drawer for the map page (geo-ui-house-style).
- **Language:**
  - typed `ar` / `en` dictionaries and `t()`;
  - `lang` / `dir` set on `<html>`;
  - the choice is kept in `localStorage` (BR-18).
- **Navigation by role:** the entries come from `GET /me`. The API still guards every route (P-01a).
**Verification:**
- E2E:
  - the first visit is Arabic RTL;
  - switching to English gives LTR and the labels change;
  - after a reload it is still English;
  - a Viewer's navigation has no Categories or Users.
**Build deps:** T-01 · **Test deps:** T-04 (signed-in shell) · **Files:** `src/client/styles/*`, `shell/*`, `i18n/*`

### T-04 — Sign in and sign out   Size: M (25 min)   Feature: F-01   FRs: FR-001, FR-007 (AC3), FR-008   AC: FR-001 AC1–AC5, FR-007 AC3, FR-008 AC1   Rules: BR-05, BR-17   ADR: 0007   Patterns: P-01a, P-02, P-08, P-09
**How:**
- **`POST /session`:**
  1. Trim the username and look it up by `UsernameKey` (any letter case). The password is never trimmed.
  2. Verify with `PasswordHasher` (220,000 iterations).
  3. If the user is inactive or the password is wrong → the same `401 SIGNIN_FAILED`.
  4. Throttle: an in-memory counter per (username, IP), 10 failures in 15 minutes. Beyond that → the same 401, and it is logged.
  5. On success: create a 256-bit token, store its SHA-256, and set the `ga_sid` cookie (ADR-0007).
- **`DELETE /session`** deletes the session row.
- **SCR-01:**
  - show / hide password;
  - a "signing in" busy state (D-06);
  - the offline banner (P-09);
  - no forgot-password or register links.
**Verification:**
- API and E2E tests per AC.
- The 11th attempt is refused with the same message.
- A username with different letter case or surrounding spaces signs in. A password with an added space does not.
**Build deps:** T-02, T-03 · **Test deps:** — · **Files:** `Auth/*`, `Endpoints/Auth.cs`, `screens/SignIn.tsx`, `api.ts`

### T-05 — Server guard: current user, role and status on every request   Size: M (25 min)   Feature: F-01   FRs: FR-003, FR-005 (AC2), FR-006 (AC2)   AC: FR-003 AC3–AC4, FR-005 AC2, FR-006 AC2   Rules: BR-01, BR-02   NFRs: NFR-003   Patterns: P-01a, P-08
**How:**
- **`SessionAuthenticationHandler`** (P-01a):
  - **one query** reads the session and the current user;
  - an idle session > 8 h is removed;
  - `LastSeenAt` is updated at most once a minute.
- **Policies:** `AnyUser` and `Admin`, set on the route groups.
- **Refusals:**
  - 401 `SESSION_ENDED` → the SPA goes to sign-in (P-09);
  - 403 `FORBIDDEN` → the no-permission page, for management addresses.
- **Route registry:** a list of every route, used by the matrix test.
**Verification:**
- Matrix test: every API route × {anonymous, Viewer, Admin, deactivated} gives the expected status.
- A role change applies on the next request.
- A deactivated user's next request gets 401.
**Build deps:** T-04 · **Test deps:** — · **Files:** `Auth/SessionAuthenticationHandler.cs`, `tests/Api/PermissionMatrixTests.cs`

### M1 — Users (F-01)

### T-06 — Users list and create user   Size: M (25 min)   Feature: F-01   FRs: FR-004, FR-002   AC: FR-004 AC1–AC6, FR-002 AC1 (users part)   Rules: BR-05, BR-17, BR-19   ADR: 0007   Patterns: P-02, P-03, P-08
**How:**
- **Create user:**
  1. P-02 on username (trimmed, length 3–30, pattern from `rules.json`), full name (≤ 100) and password policy (≥ 15, ≤ 128, blocklist, not trimmed).
  2. Check that `UsernameKey` is unique. A parallel create caught by the index → 409 `DUPLICATE` (P-03).
  3. Hash the password and insert.
- **Blocklist file:** chosen here, licence checked first (Ask first).
- **SCR-09:**
  - the list and the create dialog;
  - field errors with a red border and `aria-describedby`;
  - focus moves to the first invalid field (D-09).
**Verification:**
- API and E2E per AC:
  - length boundaries 2 / 3 / 30 / 31;
  - `Ali` vs `ali`;
  - names of 100 / 101 characters;
  - spaces only;
  - `"  ali  "` is stored as `ali`;
  - no email or mobile field.
- Two parallel creates of the same username → one 201, one 409.
**Build deps:** T-05 · **Test deps:** — · **Files:** `Endpoints/Users.cs`, `Domain/Users/*`, `screens/Users.tsx`

### T-07 — Edit another user's full name and role   Size: S (15 min)   Feature: F-01   FRs: FR-005   AC: FR-005 AC1, AC3–AC5   Rules: BR-03, BR-05, BR-19   Patterns: P-02, P-04, P-05
**How:**
- `PATCH /users/{id}` with `{fullName, role, version}`.
- The username is not editable: it is not in the request type.
- Own role change → 409 `SELF_ACTION`.
- Admin → Viewer goes through the P-05 transaction.
- The version is checked (P-04).
**Verification:**
- API and E2E:
  - the username cannot be edited;
  - an own role change is refused in the UI and in the API;
  - a 101-character name is refused and the old value is kept.
**Build deps:** T-06 · **Test deps:** — · **Files:** users module

### T-08 — Deactivate and reactivate users (last-Admin guard under concurrency)   Size: M (25 min)   Feature: F-01   FRs: FR-006, FR-009   AC: FR-006 AC1, AC3–AC5, FR-009 AC1   Rules: BR-02, BR-03, BR-04   Patterns: P-03, P-04, P-05
**How:**
- `POST /users/{id}/active` with `{active, version}`.
- **Deactivate** runs the P-05 Serializable transaction:
  1. locked count of active Admins;
  2. `LAST_ADMIN` if the count would reach 0;
  3. update with the version check;
  4. **delete that user's sessions in the same transaction**;
  5. one retry on deadlock.
- **Reactivate** sets the flag. The old password still works.
- There is no DELETE route; it returns 404 / 405.
**Verification:**
- API and E2E per AC.
- **Parallel test:** two Admins deactivate each other at the same time → at least one active Admin remains. The same for role changes.
- A deactivated user's open session gets 401 on the next request.
**Build deps:** T-06 · **Test deps:** — · **Files:** users module, `Data/AdminGuard.cs`

### T-09 — Reset another user's password   Size: S (15 min)   Feature: F-01   FRs: FR-007   AC: FR-007 AC1, AC2, AC4   Rules: BR-03, BR-05   Patterns: P-02, P-04
**How:**
- `POST /users/{id}/password` with `{password, version}`.
- The password policy is applied (not trimmed).
- An own reset → 409 `SELF_ACTION`.
- The target's sessions are **kept**: the spec does not ask to end them. They are not changed silently.
- Logged with no secret (P-12).
**Verification:**
- The old password fails and the new one works.
- An own reset is refused in the UI and in the API.
- There is no self-change UI.
**Build deps:** T-06 · **Test deps:** — · **Files:** users module

### M2 — Categories (F-03)

### T-10 — Categories list and add category   Size: M (25 min)   Feature: F-03   FRs: FR-020, FR-024, FR-002   AC: FR-020 AC1–AC6, FR-024 AC1   Rules: BR-14, BR-17, BR-19   ADR: 0017   Patterns: P-02, P-03, P-08
**How:**
- P-02 on both names: trimmed, 1–50 code points.
- **Uniqueness:**
  - `NameAr` is compared as exact text (binary collation: أ ≠ ا);
  - `NameEnKey` is compared ignoring letter case;
  - a parallel add caught by the index → 409 `DUPLICATE` on that field.
- The list shows the active-asset count per category (one grouped query).
**Verification:**
- API and E2E per AC:
  - أ vs ا accepted;
  - `Trees` / `trees` refused;
  - 50 / 51 characters;
  - spaces only;
  - `" Trees"` → `Trees`.
**Build deps:** T-05 · **Test deps:** — · **Files:** `Endpoints/Categories.cs`, `screens/Categories.tsx`

### T-11 — Rename category   Size: S (15 min)   Feature: F-03   FRs: FR-022   AC: FR-022 AC1–AC4   Rules: BR-14, BR-19   Patterns: P-02, P-03, P-04
**How:**
- `PATCH /categories/{id}` with `{nameAr, nameEn, version}`.
- The same uniqueness rules, excluding itself, so a change of letter case only is accepted.
- The version is checked.
- Assets reference the category by id, so the new name shows everywhere with no data update.
**Verification:**
- Assets (from builders) show the new name in both languages.
- A change of letter case of its own name is accepted.
- Another category's name is refused.
**Build deps:** T-10 · **Test deps:** T-15 for the E2E view · **Files:** categories module

### T-12 — Delete category only when never used   Size: S (15 min)   Feature: F-03   FRs: FR-023   AC: FR-023 AC1–AC2   Rules: BR-15   Patterns: P-03, P-08
**How:**
- `DELETE /categories/{id}`:
  1. If any asset (active **or archived**) uses it → 409 `CATEGORY_IN_USE` with the reason.
  2. Otherwise delete it.
- The FK catches a parallel asset save (P-03 race table).
**Verification:**
- A category with an active asset, or an archived one, is refused with the reason.
- An unused category is removed after the confirmation.
- Race test: delete in parallel with an asset create.
**Build deps:** T-10 · **Test deps:** — (archived asset from a builder) · **Files:** categories module

### M3 — Assets core (F-02, F-04)

### T-13 — Map screen with all active assets   Size: L (40 min)   Feature: F-04   FRs: FR-031, FR-032   NFRs: NFR-006   AC: FR-031 AC1, AC3, FR-032 AC1–AC2, FR-003 AC1   Rules: BR-09, BR-12   ADR: 0005, 0012   Patterns: P-09, P-10
**How:**
- **`GET /api/assets`:**
  - archived assets are excluded by the one shared condition `Active()`;
  - returns `points` as `[id, lng, lat, status]`, plus `rows`, `total` and `byStatus`.
- **`GET /api/config`:** returns the basemap list.
  - Streets and dark streets always.
  - Satellite only when a key is configured (T-39). Without a key, the default is streets (ADR-0005 fallback).
- **SCR-03 canvas page (geo-ui-house-style):**
  - map: MapLibre; padding for the free area; the KSA home view;
  - basemaps: gallery, attribution, "no basemap" with retry;
  - markers: clusters with per-status counts in the accessible label (D-02); status shapes; legend;
  - empty state.
**Verification:**
- API: archived assets are never returned.
- E2E, as Admin and as Viewer:
  - the number of markers equals the active count;
  - the legend is present;
  - the cluster label lists the status counts;
  - an empty database shows KSA and the empty message;
  - with no key, the satellite option is absent and streets are shown.
**Build deps:** T-05 · **Test deps:** — (assets from `seed`) · **Files:** `src/client/map/*`, `Endpoints/Assets.cs` (query), `Endpoints/Config.cs`

### T-14 — Select an asset: summary card   Size: S (15 min)   Feature: F-04   FRs: FR-033   AC: FR-033 AC1–AC2   Rules: BR-01
**How:**
- The card loads `GET /assets/{id}`.
- Edit and Delete show only for the Admin role, from `/me`.
- The API still guards those actions.
**Verification:**
- E2E:
  - the card shows the number, name, category, status and image;
  - an Admin sees Edit and Delete; a Viewer does not.
**Build deps:** T-13 · **Test deps:** — · **Files:** map screen

### T-15 — Asset details screen   Size: S (15 min)   Feature: F-02   FRs: FR-013   AC: FR-013 AC1–AC2   Rules: BR-12, BR-17   Patterns: P-08
**How:**
- SCR-05 shows all 8 fields.
- An empty image or empty notes show as empty.
- The image is never wider than the screen (D-10).
- "Show on map" opens the map with the asset selected.
- An archived or unknown id → 404 → the not-found state.
**Verification:**
- E2E per AC at 390 px and 1280 px.
- An archived asset's address → not found.
**Build deps:** T-13 · **Test deps:** — · **Files:** `screens/AssetDetails.tsx`

### T-16 — Register an asset (form, number, date)   Size: M (25 min)   Feature: F-02   FRs: FR-010, FR-014, FR-017, FR-018, FR-021   AC: FR-010 AC1–AC6, FR-014 AC1–AC2, FR-017 AC1–AC2, FR-018 AC1, FR-021 AC1   Rules: BR-06, BR-07, BR-08, BR-09, BR-17, BR-19   ADR: 0008, 0015   Patterns: P-02, P-06, P-09, P-11
**How:**
- **`POST /assets`** (multipart: the `data` part + an optional `image`), following P-06:
  1. validate (name trimmed ≤ 100; the category exists; status is one of the 3 values; notes ≤ 1,000 and not trimmed);
  2. inside the transaction: the sequence number and the Riyadh date (`TimeProvider`), plus `SearchKey`.
  - The request type has no number or date field, so client values are ignored.
  - `CreateRequestId` makes a re-submit safe (P-09).
- **SCR-06 create form:**
  - it keeps the input on any error;
  - the location comes from T-17.
**Verification:**
- API and E2E per AC.
- `FakeTimeProvider` at 23:59 and 00:01 Riyadh time.
- An invalid status is rejected by the API.
- The number is unique, including archived assets.
- **20 parallel creates → 20 different numbers.**
- The same `CreateRequestId` twice → one asset.
**Build deps:** T-13 (form route), T-10 (category list) · **Test deps:** — · **Files:** `Domain/Assets/*`, `Endpoints/Assets.cs`, `screens/AssetForm.tsx`

### T-17 — Pick the location on the map, inside KSA only   Size: M (25 min)   Feature: F-04   FRs: FR-030, FR-036   AC: FR-030 AC1–AC3, FR-036 AC1–AC3   Rules: BR-11   ADR: 0006   Patterns: P-02, P-14
**How:**
- **Server border check:**
  - NetTopologySuite *prepared geometry*, loaded once at start-up from `data/ksa-adm0.geojson`;
  - the point is rounded to 7 decimals first (ADR-0018);
  - outside → field error `OUTSIDE_KSA`.
- **UI border check:** turf, on the simplified polygon, for the instant message.
- **Picker:**
  - click or drag, **and** keyboard: a crosshair at the centre with a "Set location here" button (D-03);
  - other assets are drawn in one neutral style (D-02).
- **Shared test file:** `shared/ksa-points.json` (ADR-0006 points), run by both C# and TS.
**Verification:**
- API: a point outside is rejected.
- Both suites: the 10 fixed points give the expected result.
- E2E: a keyboard-only pick works; with no point, the form cannot be saved.
**Build deps:** T-16 · **Test deps:** — · **Files:** `src/client/map/Picker.tsx`, `Domain/Geo/Ksa.cs`, `shared/ksa-points.json`

### T-18 — Archive (delete) an asset   Size: S (15 min)   Feature: F-02   FRs: FR-012   AC: FR-012 AC1–AC4   Rules: BR-06, BR-12   Patterns: P-04
**How:**
- `POST /assets/{id}/archive` with `{version}` → `Archived = 1` (version checked).
- The row and the number are kept.
- Every query uses `Active()`.
- The image file is kept: the asset is archived, not erased.
**Verification:**
- Confirm and cancel both work.
- The archived asset is gone from the list, map, search, filters and dashboard.
- Its number is not reused.
- It cannot be reached by address or through the API.
**Build deps:** T-16 · **Test deps:** T-22 for the list E2E · **Files:** assets module

### T-19 — Nearby-asset warning   Size: M (25 min)   Feature: F-04   FRs: FR-035   AC: FR-035 AC1–AC5   Rules: BR-12, BR-13   ADR: 0018   Patterns: P-14
**How:**
- **`POST /assets/nearby-check`:**
  1. the box from latitude and distance;
  2. an indexed SQL pre-filter (same category, active, not the asset itself);
  3. haversine ≤ 10.0 m;
  4. returns the number, name and distance (0.1 m) for each match.
- **The UI calls it before saving:**
  - on create;
  - when the location changes;
  - when the category changes;
  - **not** on other edits.
- **Dialog:** lists the matches with a "View" link each (D-05). "Save anyway" continues; "Cancel" keeps the input.
**Verification:**
- **Unit tests:** `nearby-cases.json` with 9.9 / 10.0 / 10.1 m × 8 directions × latitudes 16.9 / 24.7 / 31.3, plus the old-box regression (ADR-0018).
- API at 9.9 and 10.1 m in N / E / SW.
- E2E per AC, including "an edit with no location or category change → no check".
**Build deps:** T-17 · **Test deps:** — · **Files:** `Domain/Geo/Nearby.cs`, `shared/nearby-cases.json`, form dialog

### T-20 — Edit an asset   Size: S (15 min)   Feature: F-02   FRs: FR-011   AC: FR-011 AC1–AC4   Rules: BR-06, BR-07, BR-08, BR-09, BR-11, BR-13, BR-17, BR-19   Patterns: P-02, P-04, P-09
**How:**
- `PATCH /assets/{id}` (multipart; the `data` part includes `version`).
- The same validation as create.
- The number and the date are read-only and are not in the request type.
- `SearchKey` is recomputed.
- The version is checked.
- **SCR-06 edit mode:**
  - the form keeps the input on any error;
  - the old values stay saved when a save is refused.
**Verification:**
- API and E2E per AC.
- A status change keeps only the new value.
**Build deps:** T-17, T-19 · **Test deps:** — · **Files:** assets module

### T-21 — Asset image: add, replace, remove, hidden data removed   Size: M (25 min)   Feature: F-02   FRs: FR-015   AC: FR-015 AC1–AC4   Rules: BR-10   ADR: 0009   Patterns: P-07, P-04, P-08
**How:**
- The `Images/` pipeline (ADR-0009, P-07):
  1. stream with the 5,242,880-byte limit;
  2. check the signature;
  3. decode (≤ 50 MP);
  4. `AutoOrient` and `Strip`;
  5. re-encode (JPEG 90 / PNG);
  6. temp file + rename, **then** the version-checked database update, **then** delete the old file.
- Any failure removes the new file and keeps the old image.
- The sweeper runs at start-up and daily.
- `GET /images/{file}` is for signed-in users only, with `private` cache.
- UI: "Replace" and "Remove" controls (D-11).
**Verification:**
- API:
  - a `.txt` renamed to `.jpg` → 415;
  - exactly 5,242,880 bytes is accepted, one more byte → 413;
  - a photo with GPS EXIF → the stored file has no EXIF (checked by reading it back) and is upright;
  - a **forced database failure** → the new file is deleted and the old image is unchanged;
  - an orphan file older than 1 h is removed by the sweeper.
- E2E: replace and remove.
**Build deps:** T-20 · **Test deps:** fixture images in `tests/fixtures/` · **Files:** `Images/*`, form

### T-37 — Concurrent edits: version check (core, DEC-48)   Size: M (25 min)   Feature: F-01, F-02, F-03   NFRs: NFR-012   AC: NFR-012 AC1–AC4   ADR: 0010   Patterns: P-04
**How:**
- The P-04 server part is already in each change endpoint (T-07…T-21). This task adds three things:
  - the shared `409 STALE` handling in `api.ts`;
  - the **StaleDialog** UI: the message, then "View latest" (the differing fields side by side) and "Retry with my input". An archived record disables saving;
  - the full concurrency test set.
**Verification:**
- API: the P-04 test list (edit / edit, edit / archive, image / edit, rename / rename, user edit / deactivate).
- E2E, asset form:
  - a second browser context saves first;
  - the first context's save → message, input kept, latest values viewable;
  - retry succeeds.
**Build deps:** T-21, T-11, T-07 · **Test deps:** — · **Files:** `components/StaleDialog.tsx`, `api.ts`, `tests/Api/ConcurrencyTests.cs`

### M4 — Find (F-02, F-04)

### T-22 — Asset list screen with paging   Size: M (25 min)   Feature: F-02   FRs: FR-016   AC: FR-016 AC1–AC4   Rules: BR-12   Patterns: P-10
**How:**
- SCR-04 reads the same `useAssetQuery()` as the map (P-10).
- `page` is in the URL; 50 rows per page, ordered by number.
- A table on desktop, cards on phones.
- A row opens the details; "Show on map" is also available.
- Empty state.
**Verification:** E2E per AC with 10,000 seeded assets.
**Build deps:** T-13 · **Test deps:** — · **Files:** `screens/AssetList.tsx`, `query/*`

### T-23 — Search by number or name with Arabic folding   Size: M (25 min)   Feature: F-04   FRs: FR-034   AC: FR-034 AC1–AC4, AC7, AC8   Rules: BR-16   ADR: 0012   Patterns: P-10, P-14
**How:**
- **Fold** in C# (it counts) and in TS (highlight only):
  - lower-case;
  - أ / إ / آ → ا;
  - ة → ه;
  - ى → ي;
  - remove diacritics and tatweel.
- Both run `shared/fold-cases.json`.
- `SearchKey` is set on every save (T-16, T-20). The server folds the term and uses `LIKE %term%`.
- "Clear all filters" shows as soon as there is search text (D-12).
**Verification:**
- Unit tests on both sides with the same vectors.
- API and E2E per AC.
- The same results on the list and on the map.
**Build deps:** T-22 · **Test deps:** — · **Files:** `Domain/Search/Fold.cs`, `src/client/query/fold.ts`, `shared/fold-cases.json`

### T-24 — Filters: category, status, registration-date range   Size: M (25 min)   Feature: F-04   FRs: FR-034   AC: FR-034 AC5–AC6   Rules: BR-07, BR-12   Patterns: P-10, P-11
**How:**
- The accordion filter panel: one value per filter, as approved in FR-034.
- The KPI tiles toggle `st`.
- The server builds one `WHERE` from `cat`, `st`, `from`, `to` (inclusive dates). One response feeds the list, the map and the tiles.
- An invalid range is not applied and shows a message (P-10).
**Verification:**
- API and E2E per AC.
- For 5 filter combinations: the list count = the map points = the tile total.
**Build deps:** T-23, T-27 · **Test deps:** — · **Files:** filter panel, query module

### T-25 — Map ↔ list keep the same search and filters   Size: XS (10 min)   Feature: F-04   FRs: FR-034   AC: FR-034 AC1, AC5 (both views)   ADR: 0012   Patterns: P-10
**How:**
- The view switch keeps the query string (P-10). There is no separate state to sync.
- Back and forward restore the earlier results.
**Verification:**
- E2E:
  - set the filters on the map, switch to the list → the same results and count;
  - go back → the same again.
**Build deps:** T-24 · **Test deps:** — · **Files:** router links

### M5 — Dashboard (F-05)

### T-26 — Dashboard counts   Size: M (25 min)   Feature: F-05   FRs: FR-040, FR-041, FR-042   AC: FR-040 AC1–AC2, FR-041 AC1–AC2, FR-042 AC1–AC2   Rules: BR-09, BR-12
**How:**
- `GET /dashboard` runs two grouped queries on active assets: by status, and by category with a LEFT JOIN, so categories with 0 assets still show.
- SCR-07:
  - KPI tiles;
  - a status donut;
  - per-category bars with exact numbers;
  - category names in the user's language.
**Verification:**
- API:
  - the counts exclude archived assets;
  - the sums equal the total;
  - categories with zero assets are shown.
- E2E after a status change and after an archive.
**Build deps:** T-05 · **Test deps:** — (builders) · **Files:** `Endpoints/Dashboard.cs`, `screens/Dashboard.tsx`

### M6 — Cross-cutting

### T-27 — Dates: DD/MM/YYYY everywhere and the date input   Size: M (25 min)   Feature: F-06   FRs: FR-051, FR-018   AC: FR-051 AC1, FR-018 AC2   Rules: BR-07   ADR: 0015   Patterns: P-11
**How:**
- One `formatDate()`.
- `DateField`: a masked DD/MM/YYYY text input plus a calendar you can use with the keyboard.
- It parses to ISO for the API. An invalid value is an error shown next to the field.
**Verification:**
- Unit + E2E: every date on every screen, in AR and EN, matches `\d{2}/\d{2}/\d{4}`.
- A date can be entered with the keyboard only.
**Build deps:** T-03 · **Test deps:** — · **Files:** `components/DateField.tsx`, `src/client/dates.ts`

### T-28 — Loading, error and offline states on every screen   Size: M (25 min)   Feature: F-07   FRs: FR-060   AC: FR-060 AC3   Patterns: P-08, P-09
**How:**
- Shared components:
  - loading skeletons;
  - "Could not load … Try again", which retries the GET;
  - a server error with the form kept and the `traceId` shown;
  - the offline banner on every screen, including sign-in (D-04, D-07).
- This task applies them to every screen and checks each one.
**Verification:**
- E2E with the network cut and with a forced 500:
  - the message shows;
  - the form input is kept;
  - the GET retry works;
  - a change request is not retried automatically.
**Build deps:** — · **Test deps:** the screens T-04, T-06, T-10, T-13, T-16, T-22, T-26 · **Files:** `api.ts`, shared components

### T-29 — Responsive layout and browser matrix   Size: M (25 min)   Feature: F-07   FRs: FR-060   NFRs: NFR-007   AC: FR-060 AC1–AC2   ADR: 0013
**How:**
- Turn on all Playwright projects: Chromium, Firefox, WebKit, plus the Chrome and Edge channels, at 390 × 844 and 1440 × 900.
- Fix any layout breaks.
- Safari follows DEC-51: a real device if one is available, otherwise WebKit, with the limit stated.
**Verification:**
- The full E2E suite passes on every project.
- No screen has horizontal scrolling.
- On desktop, the map and the panel sit side by side.
**Build deps:** — · **Test deps:** all screens · **Files:** CSS, Playwright projects

### T-30 — Accessibility basics   Size: M (25 min)   Feature: F-07   FRs: FR-032   NFRs: NFR-013   AC: FR-032 AC2
**How:**
- axe on each screen and in each state (dialogs open).
- Keyboard-path tests: sign in, filter, pick a location, save, dialogs, StaleDialog.
- Visible focus and labels on every element.
**Verification:**
- axe: 0 serious or critical issues per screen.
- The keyboard E2E tests pass.
**Build deps:** — · **Test deps:** T-29 · **Files:** tests, components

### T-31 — Logs   Size: S (15 min)   Feature: —   NFRs: NFR-008   ADR: 0011   Patterns: P-12
**How:**
- Fixed event ids for the ADR-0011 events.
- Serilog file sink: one file per day, 30 kept.
- A request-logging middleware with the request id and the user id.
**Verification:**
- Tests:
  - a sign-in failure, a refused permission, user changes and a STALE refusal are logged;
  - a scan of the log lines finds no password, cookie, session id or key.
**Build deps:** T-05 · **Test deps:** — · **Files:** `Program.cs`, `Logging/*`

### T-32 — Security hardening   Size: S (15 min)   Feature: —   NFRs: NFR-003, NFR-004   ADR: 0007, 0009
**How:**
- **Security headers middleware:** CSP listing our origin plus the configured map sources, `nosniff`, `Referrer-Policy`, `frame-ancestors 'none'`.
- **Change requests:** JSON-only, with a multipart `Origin` check.
- **Cookie flags.**
- **Release build:** the test-only seeding endpoint is not compiled in (P-13).
**Verification:**
- API tests on the headers and on refusing other content types.
- `dotnet list package --vulnerable --include-transitive` and `npm audit --omit=dev --audit-level=high` both report 0.
- The release build has no testing endpoint.
**Build deps:** T-21 · **Test deps:** — · **Files:** `Program.cs`, middleware

### T-33 — Text and language review   Size: S (15 min)   Feature: F-06   FRs: FR-050   AC: FR-050 AC2, AC4   Rules: BR-17
**How:**
- A typed dictionary check that `ar` and `en` have the same keys.
- Every error `code` from P-08 has a text in both languages.
**Verification:**
- Unit: the keys are equal, and every code has a text.
- E2E: switch the language on each screen; the asset name stays unchanged.
**Build deps:** T-26 · **Test deps:** — · **Files:** dictionaries

### M7 — Measure and ship

### T-34 — Performance measurement at 10,000 and 50,000 assets   Size: M (25 min)   Feature: —   NFRs: NFR-001, NFR-002, NFR-014, NFR-015   AC: FR-016 AC2, FR-031 AC2   ADR: 0012, 0013
**How:**
- A Playwright script that follows tech spec §8:
  - the published build;
  - `seed --assets 10000`, then `50000`;
  - median of 5 runs.
**Verification:** the script's report is committed to `docs/05-testing/` (evidence for Phase 05).
**Build deps:** T-02 · **Test deps:** T-13, T-22, T-24 · **Files:** `tests/perf/*`

### T-35 — Release package and run guide draft   Size: S (15 min)   Feature: —   NFRs: NFR-011   ADR: 0014
**How:**
- `scripts/package.ps1`: `npm run build` → `dotnet publish -c Release` → zip.
- The run guide draft covers:
  - the .NET runtime and SQL Server Express;
  - `migrate`, `seed` and `setup-admin`;
  - backup;
  - the reverse proxy.
**Verification:** recorded run from the zip on a clean folder: install, migrate, seed, start, sign in.
**Build deps:** T-34 · **Test deps:** — · **Files:** `scripts/package.ps1`, `docs/06-release/run-guide.md`

### Conditional / optional

### T-39 — Satellite basemap through the approved Esri key   Size: S (15 min)   Feature: F-04   NFRs: NFR-006, NFR-010   ADR: 0005
**Core since DEC-55 (2026-12-14): the BO approved the free tier.** Needs the key from the account the BO / team lead opens; until then the map runs on streets (the fallback) and T-39 waits for the key only.
**How:**
- **Key:** read from configuration (`Basemaps__EsriKey`; user secret in dev). It is never in git.
- **Satellite basemap:** `/api/config` adds the satellite basemap with the key and makes it the default (DD-11).
- **Attribution:** "Powered by Esri" + "Esri, Vantor, Earthstar Geographics, and the GIS User Community".
- **CSP:** the Esri host is added.
- **When tiles fail** (free limit reached or key refused): the existing fallback switches to streets.
**Verification:**
- With a key: satellite is the default and the attribution is visible.
- With no key, or a refused key: streets are shown and there is no console error loop.
- A scan of git and the release zip finds no key.
**Build deps:** T-13 · **Test deps:** a key from the BO's account · **Files:** `Endpoints/Config.cs`, map config

### T-36 — "My location" button (COULD)   Size: S (15 min)   Feature: F-04   FRs: FR-037   AC: FR-037 AC1–AC3
**How:**
- Uses `navigator.geolocation`.
- If permission is denied → the message from the screen spec.
- It only moves the map; it never sets an asset location by itself.
**Verification:** E2E with geolocation granted and denied (Playwright permissions).
**Build deps:** T-17 · This is the last task. It may be dropped without affecting completion (DEC-26).

### T-38 — Dropped   Feature: F-04   NFRs: NFR-006, NFR-010   ADR: 0005
**Dropped 2026-12-13.** It merged into T-13 when the team chose keyless Esri. The ID is not reused: the keyed satellite is **T-39**, because keyless use turned out not to be permitted (ADR-0005, 2026-12-14).

## Estimates (re-based, DEC-52 item 8)

**Basis: measured data, not guesses.**
- The v0.1 figure (≈ 50.5 h) was a person-time guess. It is withdrawn.
- **Measured AI throughput** (`scripts/measure-session.cjs`, ai-log):
  - Phase 02: 310k output tokens in 1 h 30 min AI time (≈ 3.4k / min);
  - Phase 03 v0.1: ≈ 67k in 15 min (≈ 4.5k / min).
- The wall-clock / AI-time ratio was 1.5 in Phase 02. The gap is user review and waits.
- Code differs from documents, because every task also runs builds and tests. So the sizes below are **wall time including test runs**:

| Size | Wall time per task | Range |
|---|---|---|
| XS | 10 min | 5–10 |
| S | 15 min | 10–20 |
| M | 25 min | 20–30 |
| L | 40 min | 30–50 |

| Milestone | Tasks | Estimate |
|---|---|---|
| M0 Foundation | 5 (2 L, 3 M) | 2.6 h |
| M1 Users | 4 | 1.3 h |
| M2 Categories | 3 | 0.9 h |
| M3 Assets core (incl. T-37) | 10 | 3.8 h |
| M4 Find | 4 | 1.4 h |
| M5 Dashboard | 1 | 0.4 h |
| M6 Cross-cutting | 7 | 2.4 h |
| M7 Measure + ship | 2 | 0.7 h |
| **Implementation, core (36 tasks)** | | **13.5 h (range 10.3–16.7 h)** |
| Conditional T-39 / optional T-36 | 2 | 0.5 h |

**Whole remaining cycle (DEC-52 item 8).** No test is cut to reach the target.

| Phase | Estimate | Range | Contents |
|---|---|---|---|
| Implementation (G4) | 13.5 h | 10.3–16.7 h | The 36 core tasks above |
| Testing & QA (G5) | 3.5 h | 3–4.5 h | TC list from every AC and BR (most already automated per task); full suite on every browser project; real Safari or the WebKit note (DEC-51); `security-review`; performance run (T-34 script); test report |
| Bug fixing & retest | 2.5 h | 2–3.5 h | Budget for about 10–15 issues at about 10–15 min each, including the retest |
| Release & delivery (G6) | 1 h | 1–1.5 h | Package; run guide tested on a clean folder; release notes; tag `v1.0.0` |
| **Total** | **20.5 h** | **16.3–26.2 h** | **≈ 2.5 working days** (8 h days); the target is about 2 days |

**How to meet the ~2-day target without cutting quality.** These are options, not assumptions:
- **P: run parallel agents after M0.** M1 + M2 (users, categories) and M4 + M5 (find, dashboard) have no build link to the M3 chain, so they can be built in separate worktrees. This saves about **3–4 h** of wall time.
  - Cost: about 20–30% more tokens, plus merge reviews.
  - It is offered to the BO. It is not decided here.
- **Checkpoint re-forecast after M0 + M1:**
  - measure the actual time per task with `measure-session.cjs`;
  - if actual / estimate > 1.2, re-plan, and tell the BO before continuing.
- **Early QA:** each task already lands with its AC tests. So Phase 05 mostly confirms and maps; it does not write tests from zero.

**Risks to the estimate:**
- the first ASP.NET web project for the team;
- the .NET 10 SDK install;
- the run time of Playwright across 5 projects;
- the time the BO needs to open the Esri account (T-39 only).

## Totals
| | Count |
|---|---|
| Tasks with an ID | 39 (T-01…T-39) |
| Core | 36 (T-01…T-35 + T-37) |
| Conditional | 1 (T-39, needs BO) |
| Optional (COULD) | 1 (T-36) |
| Dropped | 1 (T-38) |
