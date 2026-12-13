# GeoAssets — Design Verification against the Approved Requirements (DEC-47 item 1)

| | |
|---|---|
| Date | 2026-12-13 |
| Method | Independent check by a separate agent (no access to our conclusions): every AC of every FR against `screens.md` **and** the prototype code; then each finding re-checked by us in the code before acting |
| Result | 119 AC: **108 covered** in screen spec + prototype · **9 server-only** (API tests planned) · **1 spec-only** (FR-051 AC1, date input) · **1 gap** (FR-032 AC2) — plus 12 design-level findings and 3 open points |
| Scope | Approved design only; Future Enhancements view (`?proposals=1`) confirmed off by default |

## Resolution of the findings

| # | Finding | Re-checked | Action | Where |
|---|---|---|---|---|
| FR-032 AC2 / D-02 | Status by colour only: picker dots; cluster ring label gave only the count | Yes | **Fixed in prototype:** picker dots one neutral style; cluster label lists counts per status | prototype; T-13, T-17 |
| FR-051 AC1 | Native date input shows device format | Yes (known, screens.md §0) | Build: DD/MM/YYYY date field | T-27, ADR-0015 |
| D-01 | "N active assets in 3 cities" — city count is not an approved indicator, and "3" was hard-coded | Yes | **Fixed in prototype:** "N active assets" | prototype |
| D-03 | Location pick only by mouse (NFR-013) | — | Build: crosshair + "Set location here" | T-17 |
| D-04 | Offline banner never drawn (route stopped at the guard) | Yes | **Fixed in prototype**; build: offline state on every screen incl. sign-in | prototype; T-28 |
| D-05 | Nearby warning lacks "View" link per asset | — | Build | T-19 |
| D-06 | Sign-in show/hide password + busy state not in prototype | — | Build | T-04 |
| D-07 | Load / server error states only in the spec | — | Build; checklist wording corrected in screens.md §5 | T-28 |
| D-08 | screens.md SCR-02 / SCR-03 text, design-system §0, user-flows version behind the approved v0.4 prototype | Yes | **Errata 1.0.1** (text aligned with what the BO approved; no behaviour change) | screens.md, design-system.md, user-flows.md |
| D-09 | User dialogs: field errors as text only | — | Build: border, `aria-describedby`, focus first invalid | T-06 |
| D-10 | Detail image can overflow a phone | Yes | **Fixed in prototype** (max-width) | prototype; T-15 |
| D-11 | No separate "Replace" image control | — | Build | T-21 |
| D-12 | "Clear all filters" not shown while typing a search | — | Build | T-23 |
| Q-a | Trim leading / trailing spaces before length and uniqueness? | — | **BO question Q-32** | technical-spec §14 |
| Q-b | What is a "character" for limits? | — | Engineering: Unicode code points as typed (diacritic = 1) | technical-spec §3 |
| Q-c | 5 MB exact bytes? | — | Engineering: 5,242,880 bytes | technical-spec §5 |

After the prototype fixes the review suite still passes (25/25, `prototype/review-check.js`).

---

## Appendix — independent check (as delivered, unedited)

| | |
|---|---|
| Inputs | `approved-business-spec.md` v1.2 (G1) · `decisions.md` (DEC-01…47) · `screens.md` v1.0 · `user-flows.md` v0.1 · `design-system.md` v0.4 · `prototype/index.html` |
| Method | Every AC of every FR (FR-043 Dropped, skipped) checked against the screen spec **and** the prototype source code (render functions, i18n `ar:`/`en:`, validation code). Prototype read by code; not executed in a browser. |
| Default view | Confirmed: `proto.proposals = false` unless `?proposals=1` or the panel checkbox (index.html l.476, l.1198, l.1191). CR-01 icons (`catIco`, `pinHtml`, `iconpick`) and CR-02 multi-select (`fToggle`) only appear with proposals on. Ignored below. |

Legend: **C** = COVERED · **S** = SPEC ONLY · **N** = N/A-SERVER · **G** = GAP

## 1. Summary

| Result | Count |
|---|---|
| COVERED | 108 |
| SPEC ONLY | 1 |
| N/A-SERVER | 9 |
| GAP | 1 |
| **Total AC** | **119** (37 FRs, FR-043 dropped) |

Plus 12 design-level gaps / contradictions not tied to a single AC (§4), and 3 questions where the spec itself is unclear (§4.3).
Many "COVERED (UI or server)" ACs also need an API test for the server half — noted per row.

## 2. AC table

| FR | AC | Result | Where (SCR + prototype evidence) | Note |
|---|---|---|---|---|
| FR-001 | AC1 | C | SCR-01; `route()`: `if(!me)` → `#/signin` | |
| FR-001 | AC2 | C | SCR-01; `renderSignin` lookup `x.u.toLowerCase()===…toLowerCase()` | Exact-password check = server (prototype accepts any password) |
| FR-001 | AC3 | N | — | Prototype accepts any password; API/UI test on the build |
| FR-001 | AC4 | C | SCR-01 state "error"; i18n `badLogin` (same text for unknown user, deactivated user, empty password) | |
| FR-001 | AC5 | C | SCR-02 user menu; `outBtn` → `me=null` → sign-in | |
| FR-002 | AC1 | C | SCR-02; `shell()`/`canvasShell()` nav adds Categories/Users when `isAdmin()`; Add asset, Edit, Delete rendered for Admin | |
| FR-003 | AC1 | C | SCR-03/04/05/07 render for viewer1 | |
| FR-003 | AC2 | C | All Admin elements gated by `isAdmin()` (nav, bottom-bar More, Add asset, selcard Edit/Delete, list Edit, details Edit/Delete, empty-state Add) | See permissions table §3.3 |
| FR-003 | AC3 | C | SCR-02 no-permission; `renderForm/renderCategories/renderUsers/renderMore` → `renderNoAccess()` (`noAccess`) | |
| FR-003 | AC4 | N | screens.md §3 "API test" | |
| FR-004 | AC1 | C | SCR-09 Add user; `users.push({…active:true})`; new user can sign in | |
| FR-004 | AC2 | C | `userDup`, lower-case compare | |
| FR-004 | AC3 | C | `blank()` on username, full name, password; `max(100)` on full name; text under field | Field shown by text only — no red border / focus (see §4 D-09) |
| FR-004 | AC4 | C | Dialog has username, full name, role, password only | |
| FR-004 | AC5 | C | regex `^[A-Za-z0-9._-]{3,30}$` | |
| FR-004 | AC6 | C | `userBad` message states the rule; hint `userRule` under field | |
| FR-005 | AC1 | C | SCR-09 Edit dialog; `u.name=name; u.role=role` | |
| FR-005 | AC2 | N | UF-02; prototype `guard()` reloads `me` each route, but there is no way to simulate another user's role change | API test |
| FR-005 | AC3 | C | Edit dialog shows username as text (`<div class="num">`) | Server half: API test |
| FR-005 | AC4 | C | Own account: role shown as text, no select (`self`) | Server half: API test |
| FR-005 | AC5 | C | `blank(name)` / `name.length>100` → error, return before assignment | |
| FR-006 | AC1 | C | Deactivate dialog `deactQ`; sign-in refuses `!u.active` | |
| FR-006 | AC2 | C | SCR-01 banner `sessionEnded`; `guard()`; prototype panel "End session" | Server half: API test |
| FR-006 | AC3 | C | Reactivate sets `active=true` (no confirmation) | |
| FR-006 | AC4 | C | Own row: no Deactivate button | Server half: API test |
| FR-006 | AC5 | C | `lastAdmin` dialog (deactivate) and `E.g` (role change); prototype panel toast | Through the Users screen this case cannot happen (signed-in Admin is always active and cannot act on self); only via panel / server — API test needed |
| FR-007 | AC1 | C | SCR-09 Reset password dialog, `pwReset` toast | Old-password-stops-working = server test |
| FR-007 | AC2 | C | Own row: no Reset password button | Server half: API test |
| FR-007 | AC3 | C | SCR-01 has no forgot-password / recovery | |
| FR-007 | AC4 | C | No change-password item in top bar / drawer / More | |
| FR-008 | AC1 | C | SCR-01 has no create-account link | |
| FR-009 | AC1 | C | SCR-09 row actions: Edit, Reset, Deactivate/Reactivate only | Server half: API test |
| FR-010 | AC1 | C | SCR-06; `commit()` pushes asset → `visibleAssets()` feeds map, list, dashboard | |
| FR-010 | AC2 | C | Errors per field `e-name/e-cat/e-status/e-loc`, `.invalid`, first invalid focused | |
| FR-010 | AC3 | C | Counters `n/100`, `n/1000`; `max(100)`, `max(1000)` | Counting = JS `.length` (UTF-16 units) — see Q-b |
| FR-010 | AC4 | C | Image and notes not validated as required | |
| FR-010 | AC5 | C | Number/date shown as "Generated / Set automatically on save" text | |
| FR-010 | AC6 | C | No name-uniqueness check | |
| FR-011 | AC1 | C | `Object.assign(a, …)`; all views recompute | |
| FR-011 | AC2 | C | Edit mode shows number and date read-only | Server half: API test |
| FR-011 | AC3 | C | Validation on `draft` copy; `return` before `commit()` | |
| FR-011 | AC4 | N | No history UI anywhere; data model = server | |
| FR-012 | AC1 | C | SCR-05 dialog `delText`, [Delete] [Cancel] (`confirmDelete`); entry from details and map card | |
| FR-012 | AC2 | C | `archived=true`; `visibleAssets()` excludes archived everywhere (list, map, search, KPI, dashboard, category active count, nearby check) | |
| FR-012 | AC3 | N | `mkNumber()` increments; real rule server-side | |
| FR-012 | AC4 | C | `#/asset/<archived id>` → `notAvail` "This asset is not available" (also for `/edit`) | No archive screen anywhere |
| FR-013 | AC1 | C | SCR-05 `renderDetails`: number, name, category, status, registration date, coordinates + mini map, notes, image | |
| FR-013 | AC2 | C | `noImage`, `noNotes` in secondary text | |
| FR-014 | AC1 | C | SCR-06 radio group, 3 values with symbols | |
| FR-014 | AC2 | N | API test | |
| FR-015 | AC1 | C | `ifile` accept jpeg/png; preview; details `<img>` | Details image has no size limit in CSS — see D-10 |
| FR-015 | AC2 | C | MIME check + `Image()` decode → `imgType` | Real content check must be server-side too |
| FR-015 | AC3 | C | `f.size > 5*1024*1024` → `imgSize` | 5 MB definition — see Q-c |
| FR-015 | AC4 | C | Remove (`irem`); new file replaces; refused file leaves `draft.img` unchanged | No separate "Replace" control (spec lists one; i18n `replace` unused) |
| FR-016 | AC1 | C | SCR-04 table/cards: number, name, category, status (symbol+label), registration date | |
| FR-016 | AC2 | C | Paging 20 rows (`PAGE`, pager) | Load time = QA, NFR-002 |
| FR-016 | AC3 | C | Row links "Details" and "Show on map" (`pendingFocus` → zoom + select) | Selection is via links, not row click — fine |
| FR-016 | AC4 | C | `emptyMsg()` → `noAssets` | |
| FR-017 | AC1 | N | API test | |
| FR-017 | AC2 | C | Read-only in edit form; no input | Server half: API test |
| FR-018 | AC1 | N | API test incl. just-after-midnight Riyadh | Prototype uses browser local time `new Date()` |
| FR-018 | AC2 | C | Read-only in edit | Server half: API test |
| FR-020 | AC1 | C | `cats` feeds form select, filter pills/select, dashboard | |
| FR-020 | AC2 | C | `blank()` → `req` | |
| FR-020 | AC3 | C | `x.ar===ar` → `dupAr` | No trimming — see Q-a |
| FR-020 | AC4 | C | lower-case compare → `dupEn` | |
| FR-020 | AC5 | C | Exact compare, no normalisation | |
| FR-020 | AC6 | C | Counters `/50`; `max(50)`; `req` for spaces | |
| FR-021 | AC1 | C | `!draft.cat` → `req` | |
| FR-022 | AC1 | C | `catName(id)` lookup in user's language | |
| FR-022 | AC2 | C | `others` excludes self | |
| FR-022 | AC3 | C | Self excluded from duplicate check | |
| FR-022 | AC4 | C | Same checks as add | |
| FR-023 | AC1 | C | `linked` counts all assets incl. archived → `catLinked` with count; demo: Trees (archived palm) | |
| FR-023 | AC2 | C | Confirmation `delCatQ` → removed (demo: Fire hydrants) | |
| FR-024 | AC1 | C | Seed `CATS` has the 3 in AR+EN, rename works | Seed itself = data task; prototype adds a 4th demo category (allowed, DEC-13) |
| FR-030 | AC1 | C | SCR-06 picker; click → `setPoint`, coordinates shown | Pointer only — see D-03 (keyboard) |
| FR-030 | AC2 | C | Edit: click or drag marker | |
| FR-030 | AC3 | C | `pickReq` | |
| FR-031 | AC1 | C | `filtered()` from `visibleAssets()` | |
| FR-031 | AC2 | C | Clustering (`cluster:true`, donut clusters) | Timing at 10,000 = QA (NFR-002); prototype has ~411 assets |
| FR-031 | AC3 | C | `?empty=1`: map at `KSA_BOUNDS` + `noAssets` card | |
| FR-032 | AC1 | C | Pins: circle/diamond/square (`.pin.plain.GOOD/MAINT/OUT`); legend `legend` with symbol+label | |
| FR-032 | AC2 | **G** | Main-map pins OK (shape + aria-label with status text). **But** SCR-06 picker draws existing assets as colour-only circles (`circle-color` match), and cluster rings show the status mix by colour only (aria-label has only the count) | See D-02 |
| FR-033 | AC1 | C | `renderSel`: name, number, category, status, registration date, image / "No image", Details link | |
| FR-033 | AC2 | C | Edit/Delete only when `isAdmin()` | |
| FR-034 | AC1 | C | `filtered()`: number or name `includes`; shared `F` state map ↔ list | |
| FR-034 | AC2 | C | `norm()` lower-cases | |
| FR-034 | AC3 | C | `norm()` أإآ→ا, ة→ه, ى→ي | |
| FR-034 | AC4 | C | `norm()` strips U+064B–U+0652, U+0670 | |
| FR-034 | AC5 | C | Category, status (KPI tiles / pills / select), date from–to inclusive (`>=`,`<=`), AND; single value per filter (DEC-45) | Native date input shows device format — see FR-051 |
| FR-034 | AC6 | C | `rangeBad()` ignores date filter; `badRange` next to dates | |
| FR-034 | AC7 | C | Empty `q` → no text filter | |
| FR-034 | AC8 | C | `noResults` + "Clear filters" | |
| FR-035 | AC1 | C | Nearby dialog lists number, name, distance (`nearText`, `toFixed(1) m`) | Spec's per-item "View" link missing — D-05 |
| FR-035 | AC2 | C | `needCheck` on location/category change; `x.id!==a.id` | |
| FR-035 | AC3 | C | "Save anyway" → `commit()`, no reason; "Back to form" closes dialog, form kept | |
| FR-035 | AC4 | C | Same `cat`, `visibleAssets()` (active), `d<=10` | |
| FR-035 | AC5 | C | `needCheck` false → no dialog | |
| FR-036 | AC1 | C | `outKsa` on create and edit | Approximate outline (prototype limit) |
| FR-036 | AC2 | C | `inKsa()` true → saves | |
| FR-036 | AC3 | N | API test | |
| FR-037 | AC1 | C | "My location" → `flyTo` | COULD |
| FR-037 | AC2 | C | GPS only centres; point still picked | |
| FR-037 | AC3 | C | Refused → `locDenied` toast; form works | Spec says "small note"; prototype uses a toast |
| FR-040 | AC1 | C | SCR-07 `visibleAssets().length` | |
| FR-040 | AC2 | C | `?empty=1`: all 0 + `noAssets` note | |
| FR-041 | AC1 | C | Per-category rows in user's language, exact counts | Spec says "bar chart + table"; prototype = bars with exact numbers (no separate table) — acceptable |
| FR-041 | AC2 | C | All `cats` listed incl. 0 (Fire hydrants) | |
| FR-042 | AC1 | C | 3 status tiles + donut + list with counts | |
| FR-042 | AC2 | C | Computed on each render | |
| FR-050 | AC1 | C | `lang` default `"ar"`, `<html dir=rtl>` | |
| FR-050 | AC2 | C | `setLang()` switches i18n, legend, category names, `dir` | Pager aria-labels "prev"/"next" not translated (minor) |
| FR-050 | AC3 | C | `localStorage ga-lang` | |
| FR-050 | AC4 | C | Names/notes rendered via `esc()` only | |
| FR-051 | AC1 | S | All displayed dates use `fmtDate` DD/MM/YYYY (list, details, map card, form, filter summary). **Date inputs** use native `<input type=date>` → device format (e.g. mm/dd/yyyy) | screens.md §0 requires a localised DD/MM/YYYY picker in the build → must become a Phase 03 task |
| FR-060 | AC1 | C | Media queries ≤767 / ≤1023, `table.stack`, cards; review-check.js 4 no-scroll checks (not re-run here) | Details image unconstrained — D-10 |
| FR-060 | AC2 | C | Canvas map with floating panels ≥1024; `grid2` on forms/details | |
| FR-060 | AC3 | C | `guard()` → `offline` toast; form DOM and `draft` kept | Persistent banner never actually shown — D-04 |

## 3. Rule, limit and permission checks

### 3.1 Business-rule messages (rules a user can violate)

| BR | Can the user violate it in the UI? | screens.md message | Prototype message (i18n key) | Result |
|---|---|---|---|---|
| BR-01 | Via direct address | "You do not have access to this page" | `noAccess` | OK |
| BR-02 | Session after deactivation | "Your session ended…" | `sessionEnded` | OK (role change: server only) |
| BR-03 | Last Admin (deactivate / demote) | "At least one active Admin is required." | `lastAdmin` (dialog + `E.g` + panel toast) | OK — own actions not offered; last-Admin case reachable only via panel/server |
| BR-04 | No (absence) | — | — | n/a |
| BR-05 | Username format / duplicate | "Username must be 3–30…", "This username already exists." | `userBad`, `userDup`, hint `userRule` | OK |
| BR-06 | No (read-only) | — | — | n/a |
| BR-07 | Date range from > to | message next to dates | `badRange` | OK |
| BR-08 | Required / name 100 / notes 1,000 | "This field is required." / "Maximum 100 / 1,000 characters." | `req`, `max(100)`, `max(1000)` | OK |
| BR-09 | No (3 radios) | — | — | n/a (server) |
| BR-10 | Type / size | "Only JPG or PNG…", "…5 MB or smaller." | `imgType`, `imgSize` | OK |
| BR-11 | No point / outside KSA | "Pick the asset location…", "…inside Saudi Arabia." | `pickReq`, `outKsa` | OK |
| BR-12 | Archived via address | "This asset is not available" | `notAvail` | OK |
| BR-13 | Nearby | Nearby dialog | `nearTitle`, `nearText`, `saveAnyway`, `back` | OK (no "View" link, D-05) |
| BR-14 | Duplicate / blank / 50 | dup AR / dup EN / max 50 / required | `dupAr`, `dupEn`, `max(50)`, `req` | OK |
| BR-15 | Delete linked category | "…linked to N assets." | `catLinked(n)` | OK |
| BR-16 | No (matching only) | "No assets match…" | `noResults` | n/a |
| BR-17/18 | No | — | — | n/a |
| BR-19 | Spaces-only in every mandatory field | "This field is required." | `blank()` → `req` on asset name, category, status, location, username, full name, initial password, reset password, category AR/EN | OK |

### 3.2 Field limits (DEC-30, DEC-31, DEC-41, DEC-06)

| Field | Approved limit | screens.md | Prototype validation | Counter / hint | Result |
|---|---|---|---|---|---|
| Asset name | 1–100, blank rejected | SCR-06 counter 0/100 | `blank` → req; `>100` → `max(100)` | `n/100` | OK |
| Notes | 0–1,000 | SCR-06 counter 0/1,000 | `>1000` → `max(1000)` | `n/1000` | OK |
| Username | 3–30, `[A-Za-z0-9._-]`, unique ignoring case | SCR-09 | regex + `userDup` | hint `userRule` | OK |
| Full name | 1–100, blank rejected (create + edit) | SCR-09 0/100 | `blank`, `>100` | `n/100` | OK |
| Category AR name | 1–50, unique exact | SCR-08 0/50 | `blank`, `>50`, `dupAr` | `n/50` | OK |
| Category EN name | 1–50, unique ignoring case | SCR-08 0/50 | `blank`, `>50`, `dupEn` | `n/50` | OK |
| Image | 1, JPG/PNG, ≤ 5 MB | SCR-06 | MIME + decode + size | hint `imgHint` | OK (see Q-c) |
| Password | policy = Technical Spec | SCR-09 "policy from Tech Spec" | blank only | — | Deferred to Phase 03 (expected) |

No `maxlength` attributes, so over-limit input reaches the message (good for AC3/AC6 testing). Leading/trailing spaces are counted and compared as typed (Q-a).

### 3.3 Permissions (spec §3) vs what viewer1 gets in the prototype

| Action | Spec Admin / Viewer | Prototype viewer1 | Result |
|---|---|---|---|
| Sign in / out | Yes / Yes | Sign in OK; Sign out in top bar and drawer | OK |
| List, details, map | Yes / Yes | `#/assets`, `#/assets/list`, `#/asset/:id` render | OK |
| Search & filter | Yes / Yes | Map panel + KPI tiles + list filters | OK |
| Dashboard | Yes / Yes | `#/dashboard` renders | OK |
| Create / edit / archive assets | Yes / No | No Add asset (title card, list head, empty state); no Edit/Delete on map card, list, details; `#/new`, `#/asset/:id/edit` → no-access | OK |
| Manage categories | Yes / No | Not in nav/drawer/bottom bar; `#/categories` → no-access | OK |
| Manage users | Yes / No | Not in nav; `#/users`, `#/more` → no-access | OK |
| Own deactivate / role / reset (Admin) | No / No | Own row: Edit (full name only), role read-only, no Reset/Deactivate | OK |
| Change own password | No / No | Nothing offered | OK |
| Server refusal | — | Not simulated (prototype) | API tests (FR-003 AC4, NFR-003) |

## 4. Gaps and contradictions

### 4.1 AC-level gap

**D-02 (FR-032 AC2, NFR-013 / DEC-38): status shown by colour only on two map surfaces.**
- SCR-06 location picker: existing assets drawn as status-coloured circles (`pickMap` layer `others`, `circle-color` match) → status by colour only. This layer is not in screens.md at all.
- SCR-03 clusters: the ring splits by status colour; no shape, no label; aria-label is only `"<n> — Details"`.
- Fix (design only): in the picker, either draw the same status shapes as the main map or draw all existing assets in one neutral style (their status is not needed for placing a point), and add the layer to SCR-06 spec. For clusters, add the per-status counts to the aria-label / tooltip (e.g. "42: 30 good, 8 needs maintenance, 4 out of service"), or state in screens.md that the ring is supplementary and the count is the information.

### 4.2 Design-level gaps / contradictions (not one AC)

| ID | Issue | Where | Suggested fix (design side) |
|---|---|---|---|
| D-01 | **Unapproved indicator "in N cities".** `subOf(n,c)` prints "411 active assets in 3 cities" (AR: «… في 3 مدن»); the city count is hard-coded `3` (`0` when empty). City is not an asset field (DEC-03 excluded city/district) and screens.md says only FR-040…042 indicators are approved (house-style rule zero). | SCR-03 title card, SCR-04 heading, SCR-07 lead text, Total KPI hint | Show "N active assets" only; remove the city phrase from `subOf` in both languages. |
| D-03 | **Location picking has no keyboard path (NFR-013 keyboard use).** Picking = mouse click / marker drag only; on error focus goes to `#pick` (a non-focusable div). design-system §7 promises "keyboard path for every action". screens.md SCR-06 says "crosshair point" but the prototype has no crosshair. | SCR-06 | Implement the spec'd crosshair: fixed crosshair at map centre + a "Set location here" button; arrow keys / +/- move the map. Focus the map container on error. (No coordinate typing needed — DEC-09.) |
| D-04 | **Offline banner never appears.** `pcpOffline` → `route()` → `guard()` returns false (toast) **before** any render, so the `proto.offline` banner in `shell()/canvasShell()` is dead code; `route()` has already removed map instances, leaving a blank map / picker. SCR-01 lists a "no connection" state but `renderSignin` has none. | SCR-01, SCR-02, prototype | Render the current page with the banner when offline (only block the save/server calls); add the banner to SCR-01. AC3 itself is met by the toast + kept input. |
| D-05 | Nearby dialog: screens.md lists a "View" link per nearby asset; prototype has none. | SCR-06 dialog | Add the link (opens details without losing the form — e.g. new tab / side sheet), or remove it from the spec. |
| D-06 | SCR-01 "password (show / hide)" and "signing in (button busy)" state are in the spec, not in the prototype (i18n `show` unused). | SCR-01 | Add to prototype or mark as build-only. |
| D-07 | Error states only in spec: "Could not load assets. Try again." (SCR-03/04), SCR-05/07/08/09 error, SCR-06 "server error (input kept)", SCR-08 loading — no i18n text, not prototyped. §5 checklist marks the states PASS. | SCR-03…09 | Accept as SPEC ONLY but state it in §5 (now reads as fully shown), or add an "error" toggle to the prototype panel. |
| D-08 | **Document drift vs. approved v0.4 layout.** (a) SCR-02 still describes a desktop top bar on all screens; SCR-03 uses a drawer (DD-12). (b) SCR-03 says summary is "side panel on desktop, bottom sheet on mobile" and filters open via a "Filters (n)" button on mobile; prototype uses a bottom-centre card and a foldable panel. (c) design-system §0 "Yes" list still says "Category icons inside status shapes" — contradicts DD-08 = B / DEC-44; CSS comment l.173 likewise. (d) user-flows.md still "0.1 (for review)" although G2 approved. | screens.md, design-system.md, user-flows.md | Update the text to the approved v0.4 behaviour through the change process (CR / new version), since these are approved documents. |
| D-09 | User dialogs (SCR-09): errors shown as text only — no `.invalid` border, no `aria-describedby` on full name / password, no focus on first invalid field. Asset form and category dialog do all three (design-system §7). | SCR-09 | Same pattern as SCR-06/08. |
| D-10 | Details image (`renderDetails`) has no `max-width`; a large photo can overflow on a 360 px phone (FR-060 AC1) — not covered by review-check (demo data has no images). | SCR-05 | `max-width:100%` + fixed max height, like `.selcard img`. |
| D-11 | Image "Replace" control in spec; prototype reuses "Choose / take photo" (i18n `replace` unused). Behaviour is correct (FR-015 AC4). | SCR-06 | Label the button "Replace" when an image exists. |
| D-12 | Map view: "Clear all filters" button is only rendered when the panel re-renders; typing a search alone does not show it (`fq.oninput` calls only `drawMap`). | SCR-03 | Re-render the button on search input. |

Minor, no action needed but worth knowing: FR-037 AC3 uses a toast where the spec says "small note"; FR-041 shows bars with exact numbers instead of "bar chart + table"; pager aria-labels "prev/next" are not translated; the BR-03 last-Admin refusal cannot be reached through the Users screen (only via the prototype panel), so QA must test it via API; FR-005 AC2 (role change during a session) is not simulated — API test.

### 4.3 Questions (the spec is unclear — do not decide in design)

| ID | Question | Affects | To |
|---|---|---|---|
| Q-a | Are leading/trailing spaces removed before checking limits and uniqueness? E.g. category "Trees " vs "Trees", username " ali", a 100-character name plus a trailing space. BR-17 says text is stored exactly as entered; BR-14 says "exact text". The prototype compares and counts as typed. | BR-05, BR-08, BR-14, BR-19; FR-004, FR-010, FR-020, FR-022 | BO (business behaviour) |
| Q-b | What is a "character" for the 100 / 1,000 / 50 / 30 limits — does an Arabic diacritic (tashkeel) count as one? Prototype counts UTF-16 units (`.length`). | FR-004, FR-010, FR-020 | Engineering clarification (ADR / tech spec); BO only if it changes what users can type |
| Q-c | 5 MB = 5,000,000 or 5,242,880 bytes? Prototype uses 5 × 1024 × 1024. Needed for the boundary test. | BR-10, FR-015 AC3 | Tech spec (engineering) |

Phase 03 follow-ups from this check: localised DD/MM/YYYY date picker (FR-051), Asia/Riyadh creation date (FR-018 AC1), API tests for every "server half" listed in §2.
