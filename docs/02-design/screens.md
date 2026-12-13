# GeoAssets — Screen Specifications

| | |
|---|---|
| Version | 1.0.1 — **approved (G2, DEC-43)**; CR-01 / CR-02 kept apart as Future Enhancements (DEC-44, DEC-45); errata 1.0.1 aligns SCR-02 / SCR-03 text with the approved v0.4 prototype (`design-verification.md` D-08) — no behaviour change |
| Date | 2026-12-13 |
| Input | `approved-business-spec.md` v1.2, `user-flows.md` |
| Prototype | `prototype/index.html` (open in a browser; internet needed for map tiles) · online: https://karimibrahimk.github.io/Geo_assets/docs/02-design/prototype/index.html (GitHub Pages, branch `main`) |
| Skill | `product-designer` |

Every screen works in Arabic (RTL, default) and English (LTR), on phones (≈ 360–430 px) and desktop.
"Admin only" elements are **not rendered** for a Viewer (FR-003 AC2) and the server refuses them anyway (BR-02).

## 0. How to review

1. Download the repo and open `docs/02-design/prototype/index.html` in a current browser (internet needed for map tiles and fonts).
2. Sign in as `admin1`, `admin2` or `viewer1` with any password (`viewer2` is deactivated — sign-in is refused).
   Shortcut links: `index.html?as=admin1`, `?as=viewer1&lang=en`, `?as=admin1&empty=1` (no data).
3. The sun / moon button switches **light / dark**; `?theme=dark` opens directly in dark. The dark **Prototype panel** (bottom corner) switches role, shows the no-data, offline and slow-loading states,
   and ends the session (deactivates the current account) to show UF-02. It also has **"Show future enhancements"**
   (`?proposals=1`) — see §1a; off by default, so the prototype shows the approved design (DEC-46).
4. Try: search «انارة»; filters; Map ↔ List; add an asset next to the light pole on King Fahd Rd (Riyadh) to see the
   **nearby warning**; pick a point outside Saudi Arabia; delete the "Trees" category (refused — it has an archived
   asset); deactivate the last Admin (refused).
5. Screenshots of every screen and of these scenarios: `docs/02-design/screenshots/`.

**Prototype limits (not design decisions):** date fields use the browser's native picker, whose display format follows the device (e.g. mm/dd/yyyy) — the build must show DD/MM/YYYY (BR-07) with a localised picker; MapLibre GL with Esri World Imagery (satellite) and OpenFreeMap (streets) make the map real for review — engine, providers, licence and cost are
an ADR in Phase 03 (DEC-19 / NFR-010); the KSA border is an approximate outline (real boundary dataset in Phase 03); data lives in the
page and resets on reload; the asset number format `A-000123` is a placeholder (DEC-04); no real authentication.

## 1a. Approved design vs. future enhancements (DEC-46, DEC-47)

| | Approved design (built in this release) | Future enhancements (not in scope) |
|---|---|---|
| What | Everything in this document except the rows marked FE | CR-01 category icon (DD-08), CR-02 several values in one filter (DD-13) — register: `docs/future-enhancements.md` |
| Prototype | Default view | Only with "Show future enhancements" / `?proposals=1`; marked "Future enhancement (CR-xx) — not in the current scope" |
| Map markers | Status shape (● ◆ ■) only, colour + shape + label | Category icon inside the shape |
| Filters | One value per filter (FR-034): category, status, registration date | Several categories / statuses at once |
| Screenshots | All files without prefix | Files starting with `fe-` |
| Phase 03 | Planned, tasked and tested | Not planned |

## 1. Design decisions for review

| ID | Decision | Options | Recommendation |
|---|---|---|---|
| DD-01 | Map and list | **A** — one *Assets* screen with a Map / List switch sharing one search & filter bar · **B** — two separate screens, filters copied between them | **A**: DEC-14 says results apply to both; one bar makes that automatic, fewer screens (NFR-005), no "filters lost" moment when switching. B gives each view its own URL but duplicates controls. |
| DD-02 | Home after sign-in | **A** — Assets (map) · **B** — Dashboard | **A**: the core task is finding / registering assets; the dashboard is one click away. |
| DD-03 | Asset form location picker | **A** — map inside the form · **B** — "pick on main map" mode | **A**: the user never loses the form; same component on mobile and desktop. |
| DD-04 | Mobile navigation | **A** — bottom bar (Assets, Dashboard, More) · **B** — menu button | **A**: one-tap access to the two screens everyone uses; admin pages under "More". |
| DD-05 | Status symbols | Shape **and** color **and** text label: Good = circle ●, Needs maintenance = diamond ◆, Out of service = square ■ (v0.2: diamond replaces triangle so a category icon fits inside the marker) | Required by FR-032 AC2 / NFR-013 (not color alone). |
| DD-06 | Digits in Arabic UI | **A** — Western digits 0–9 in both languages · **B** — Arabic-Indic digits ٠–٩ in Arabic | **A**: asset numbers, counts and dates look the same in AR and EN and in search. B is more traditional; switching later is a display setting only. |
| DD-07 | Light and dark appearance | **A** — both themes, switch in the top bar, remembered on the device, first visit follows the device setting · **B** — light only | **A** (requested by the team): dark suits long sessions and control-room screens; both themes meet the same contrast checks (design-system §1). No business data involved. |
| DD-08 | Category icon on map markers | **A** — each marker shows its category icon (Bootstrap Icons) inside the status shape; Admin picks the icon per category · **B** — status shape only **Decided: B** for this release. A was raised as CR-01 (new category attribute); the BO kept it as a **Future Enhancement** (DEC-44). Prototype default = B; A visible only in the future-enhancements view. |
| DD-09 | Motion on the map | Markers "breathe" (gentle scale + halo) when zoomed in to street level; the selected marker pulses; clusters show the status mix as a ring | Draws the eye to what is being inspected; switched off when the device asks for reduced motion (NFR-013). |
| DD-10 | Assets screen layout (v0.3) | **A** — spatial pattern: map fills the screen, floating title card + 4 KPI tiles (total / good / maintenance / out — tiles act as status filters), foldable filters panel, map tools (zoom, satellite / streets, whole kingdom), selected-asset card at the bottom · **B** — side panel next to the map (v0.1/v0.2) | **A** — the team's established pattern for GIS products (house style, design-system §0); more information visible without losing the map. On phones the map comes first and the panels stack below. |
| DD-11 | Default basemap | **A** — satellite, switch to streets · **B** — streets | **A** (team's choice); licence / cost of the imagery provider decided in Phase 03 before any commitment (DEC-19). |
| DD-13 | Several values inside one filter (category, status) | **A** — single value per filter, as approved (FR-034 AC5 does not say several) · **B** — pick several categories / statuses at once: a value matches if it is any of the picked ones (OR inside a filter), filters still combine with AND; the summary shows the picked names (or "n selected"); KPI status tiles toggle the same way **Decided: A** for this release (FR-034 as approved). B was raised as CR-02; the BO kept it as a **Future Enhancement** (DEC-45). Prototype default = A; B visible only in the future-enhancements view. |
| DD-12 | Map screen structure (v0.4, `geo-ui-house-style`) | Canvas page: no top bar, app menu as a drawer from the title card; free-area padding (panels never hide the opening view); filter accordion with pills (category, status, registration date — the FR-034 filters, nothing added); map tools column: zoom, layers (show / hide the asset layer), basemap gallery (satellite, streets, dark streets, no basemap; fallback to "no basemap" with retry when tiles fail), whole kingdom; metric scale bar | Presentation only — same data and functions as spec v1.2. |

**Deliberate deviations from the house style** (rule zero: the approved business and licences win)

| House-style rule | GeoAssets | Why |
|---|---|---|
| Selected-item card: at most 2 actions | Details, Edit, Delete (Admin) | FR-033 AC2 requires Edit and Delete there |
| KPI grid up to 6 tiles | 4 tiles (total + 3 statuses) | Only these indicators are approved (FR-040…042) |
| Analytics column and operational-indicators row | Not used | Would need indicators not in the approved spec; user decision "structure only" |
| Map credit hidden | Credit kept, compact | Esri and OpenStreetMap terms require attribution |
| Chart-on-map feature | Not used | Not in scope (user decision) |

These are design choices inside the approved scope — none changes business behaviour.

## 2. Screens

### SCR-01 — Sign-in · Admin, Viewer
- **Purpose:** enter the system (UF-01).
- **Regions:** product name; language switch (AR / EN); username; password (show / hide); "Sign in".
- **Not present:** "forgot password", "create account", email (FR-007 AC3, FR-008).
- **States:** default · signing in (button busy) · error "Username or password is incorrect" (generic, FR-001 AC4) ·
  deactivated account (same generic message is acceptable; server refuses) · session ended (banner "Your session
  ended. Please sign in again.") · no connection (banner).
- **FRs:** FR-001, FR-007 (AC3), FR-008, FR-050.

### SCR-02 — Application shell · Admin, Viewer
- **Desktop:** top bar — product name, *Assets*, *Dashboard*, *Categories* (Admin), *Users* (Admin), language
  switch, user menu (name, role, Sign out). **Exception (DD-12):** the map screen (SCR-03) has no top bar; the same
  entries open from the menu button in its title card as a drawer.
- **Mobile:** top bar (name, language, sign out) + bottom bar *Assets* · *Dashboard* · *More* (Admin only — opens a
  page with *Categories* and *Users*).
- **States:** normal · no connection banner "A connection is required. Your form is kept." (FR-060 AC3) ·
  no-permission page "You do not have access to this page" with a link home (FR-003 AC3).
- **FRs:** FR-003, FR-050, FR-060.

### SCR-03 — Assets: map view (home) · Admin, Viewer
- **Layout (v0.4, DD-10 + DD-12):** canvas page with the app menu in a drawer; spatial pattern — see design-system §4 and the `geo-ui-house-style` skill. The bullets below list the content of the floating
  panels; the status filter lives in the KPI tiles on this screen and in a select on the list view.
- **Regions:**
  - **Filters panel (floating, foldable — DD-12):** search (number or name), then an accordion with one row per
    filter — category, status, registration date from / to — each showing its current value; title "Filters (n)"
    with the number of active filters; "Clear all filters"; result count. Same filters and results as SCR-04.
    On mobile the panel sits under the map.
  - **Map:** opens on Saudi Arabia; active assets only; grouped with counts when dense; status symbols (DD-05).
  - **Legend:** 3 statuses with symbol + label.
  - **Selected-asset card** (bottom of the map, ~300 px; under the map on mobile): number, name, category, status,
    image thumbnail, registration date, "Details", and (Admin) "Edit" / "Delete".
  - **KPI tiles:** total + one per status (FR-040…042 values for the current search); a status tile toggles that
    status filter.
  - **"Add asset"** button (Admin).
  - **Map / List** switch.
- **States:** loading (skeleton + spinner on map) · no assets at all "No assets registered yet" (+ "Add asset" for
  Admin) · no results "No assets match your search" + "Clear filters" · invalid date range message next to dates ·
  error loading "Could not load assets. Try again." · no connection.
- **FRs:** FR-031, FR-032, FR-033, FR-034, FR-012 (delete entry point), FR-013 (link), FR-050, FR-060.

### SCR-04 — Assets: list view · Admin, Viewer
- **Regions:** same search & filter bar (state shared); table: number, name, category, status (symbol + label),
  registration date (DD/MM/YYYY); paging; row actions: "Details", "Show on map", (Admin) "Edit".
- **Mobile:** rows become cards with the same fields.
- **States:** loading rows · empty "No assets registered yet" · no results · error · no connection.
- **FRs:** FR-016, FR-034, FR-051.

### SCR-05 — Asset details · Admin, Viewer
- **Regions:** all 8 fields — number, name, category (in the user's language), status, location (small map),
  image (or "No image"), notes (or "No notes"), registration date. Admin: "Edit", "Delete".
- **States:** loading · not found / archived ("This asset is not available") · error.
- **Dialog — Delete (archive) confirmation:** "Delete asset <number>? It will disappear from the map, the list and the
  dashboard." [Delete] [Cancel] (FR-012 AC1).
- **FRs:** FR-013, FR-012, FR-051, FR-050 (AC4: name / notes shown as entered).

### SCR-06 — Asset form (create / edit) · Admin only
- **Regions:** name (counter 0/100); category (select); status (3 options with symbols); notes (counter 0/1,000);
  image (choose file / take photo on mobile through the browser; preview; replace; remove); location map with
  crosshair point, coordinates shown read-only, "My location" (COULD); in edit mode, number and registration date
  shown read-only. [Save] [Cancel].
- **Validation messages (next to the field):**
  | Rule | Message |
  |---|---|
  | BR-08 / BR-19 required or blank | "This field is required." |
  | BR-08 name > 100 / notes > 1,000 | "Maximum 100 characters." / "Maximum 1,000 characters." |
  | BR-10 type | "Only JPG or PNG images are allowed." |
  | BR-10 size | "The image must be 5 MB or smaller." |
  | BR-11 no point | "Pick the asset location on the map." |
  | BR-11 outside KSA | "The location must be inside Saudi Arabia." |
- **Dialog — Nearby warning (BR-13):** "Similar assets nearby — N assets of the same category within 10 m:" list
  (number, name, distance in m, "View"). [Save anyway] [Back to form]. No reason field.
- **States:** new · edit (loading existing values) · saving · saved toast "Asset <number> saved" · server error
  (input kept) · location permission refused (form works; small note) · no connection (input kept).
- **FRs:** FR-010, FR-011, FR-014, FR-015, FR-017, FR-018, FR-021, FR-030, FR-035, FR-036, FR-037.

### SCR-07 — Dashboard · Admin, Viewer
- **Regions:** total active assets (large number); assets per status (3 tiles with symbol, label, count, share);
  assets per category (horizontal bar chart + table with exact counts, categories with 0 included).
  Counts only — no click-through (FR-043 dropped, FE-14).
- **States:** loading · zero assets (all 0, note "No assets registered yet") · error.
- **FRs:** FR-040, FR-041, FR-042.

### SCR-08 — Categories · Admin only
- **Regions:** table (Arabic name, English name, active assets); "Add category"; row actions Rename, Delete.
- **Dialog — Add / Rename:** Arabic name (0/50), English name (0/50). Messages: required / blank; "Maximum 50
  characters."; "A category with this Arabic name already exists."; "A category with this English name already
  exists." (case-insensitive).
- **Dialog — Delete:** if linked to any asset (active or archived): "This category cannot be deleted because it is
  linked to N assets." [OK]; else confirmation.
- **States:** loading · empty "No categories yet" · error.
- **FRs:** FR-020, FR-022, FR-023, FR-024.

### SCR-09 — Users · Admin only
- **Regions:** table (username, full name, role, status); "Add user"; row actions Edit, Reset password,
  Deactivate / Reactivate. The signed-in Admin's own row shows "(you)" and no role / deactivate / reset actions.
- **Dialog — Add user:** username (3–30), full name (0/100), role (Admin / Viewer), initial password.
  Messages: "Username must be 3–30 characters: English letters, digits, . _ -"; "This username already exists.";
  required / blank; "Maximum 100 characters."
- **Dialog — Edit:** full name, role (username read-only).
- **Dialog — Reset password:** new password (policy from the Technical Spec).
- **Dialog — Deactivate:** "Deactivate <name>? They will not be able to sign in." Refusal: "At least one active
  Admin is required."
- **States:** loading · error. No "Delete user" anywhere (FR-009).
- **FRs:** FR-004, FR-005, FR-006, FR-007, FR-009.

## 3. FR → screen mapping

| FR | Screen(s) | | FR | Screen(s) |
|---|---|---|---|---|
| FR-001 | SCR-01 | | FR-020 | SCR-08 |
| FR-002 | SCR-02 (all Admin entries) | | FR-021 | SCR-06 |
| FR-003 | SCR-02, all screens (Admin elements hidden); AC4: `n/a` — API test | | FR-022 | SCR-08 |
| FR-004 | SCR-09 | | FR-023 | SCR-08 |
| FR-005 | SCR-09; AC2 role change on next request: `n/a` — API test | | FR-024 | `n/a` — demo data seed; checked on SCR-08 |
| FR-006 | SCR-09; AC2 session ended: SCR-01 banner + API test | | FR-030 | SCR-06 |
| FR-007 | SCR-09, SCR-01 (no recovery link) | | FR-031 | SCR-03 |
| FR-008 | SCR-01 (absence) | | FR-032 | SCR-03, SCR-04, SCR-05 |
| FR-009 | SCR-09 (absence) + API test | | FR-033 | SCR-03 |
| FR-010 | SCR-06 | | FR-034 | SCR-03, SCR-04 |
| FR-011 | SCR-06 | | FR-035 | SCR-06 (nearby dialog) |
| FR-012 | SCR-05, SCR-03 (dialog) | | FR-036 | SCR-06; AC3: `n/a` — API test |
| FR-013 | SCR-05 | | FR-037 (COULD) | SCR-06 |
| FR-014 | SCR-06; AC2: `n/a` — API test | | FR-040…042 | SCR-07 |
| FR-015 | SCR-06, SCR-05 | | FR-050 | all screens |
| FR-016 | SCR-04 | | FR-051 | SCR-04, SCR-05 (all dates) |
| FR-017 | `n/a` — server rule; number shown read-only on SCR-05/06; API test | | FR-060 | all screens |
| FR-018 | `n/a` — server rule; date shown read-only on SCR-05/06; API test | | | |

Every user-facing MUST FR has a screen; back-end parts are `n/a` with their verification.

## 4. Business-rule messages
Every BR a user can violate has a visible message: BR-05 / BR-19 (SCR-09), BR-08 / BR-10 / BR-11 / BR-19 (SCR-06),
BR-13 (SCR-06 dialog), BR-14 / BR-15 / BR-19 (SCR-08), BR-03 (SCR-09), BR-16 / BR-07 date range (SCR-03/04).
Rules the user cannot violate through the UI (BR-02, BR-06, BR-09 server side, BR-12, BR-17, BR-18) are verified by
tests, not messages.

## 5. Design review checklist (product-designer skill)

| Check | Result | Evidence |
|---|---|---|
| Every user-facing FR on a screen; other FRs `n/a` + verification | PASS | §3 |
| Every BR the user can violate has a visible message | PASS | §2 messages, §4; scenario screenshot |
| Every screen: empty, loading, error, no-permission; AR + EN; mobile + desktop | PASS for empty, loading ("slow" toggle), no-access, offline, session ended; load / server error states are specified only — built in T-28 (design-verification D-07) | screenshots |
| NFR-013 basics: labels, visible focus, contrast (measured), status not by color alone, keyboard order | PASS for labels / focus / contrast / symbols; full keyboard and screen-reader pass is a QA test (Phase 05) | design-system §1, §5 |
| No business behaviour added | PASS — layout choices only; the two business ideas (CR-01, CR-02) went to the BO and are Future Enhancements, shown only in a separate view (§1a) | §1, §1a |
| Visual check at 390 px and 1280 px | PASS after fixes (4 layout defects found and fixed: map height, mobile overflow, mobile filters, admin tables on mobile) | screenshots |
| Every screen reachable from the navigation on desktop and mobile | PASS after fix (Users was unreachable on mobile → "More" page) | mobile screenshot |
| Rule checks in the prototype (v0.4) | `prototype/review-check.js` (Playwright, real browser): 25/25 PASS (after DEC-46) — 4 mobile no-scroll, 7 rule scenarios, 11 house-style checks (no top bar, drawer open / Esc / no map resize, opening view in free area, accordion drives tiles + map + count, one row open, fold enlarges free area and persists, no-basemap, layers toggle), **approved-default checks** (no category-icon field; single-value filter, status-shape pins, no proposal marks), **future-enhancements view** check (`proposals=1`: 2 categories × 2 statuses give the expected count on list count and map, marked as future enhancement). Before DEC-46: 24/24. Earlier v0.3: 4 mobile no-scroll checks + 7 rule scenarios PASS (BR-03, BR-11, BR-13, BR-15, BR-16, BR-19, KPI status filter); 12/12 helper tests PASS; earlier: 12/12 helper tests + 4 scripted scenarios PASS (search normalisation, KSA inside/outside, 10 m distance, username rule; nearby warning, outside KSA, blank fields, category delete refused) | session log (`ai-log.md`) |
