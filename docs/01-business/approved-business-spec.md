# GeoAssets — Business Specification

| | |
|---|---|
| Version | **1.0-RC1** (release candidate) |
| Date | 2026-12-13 |
| Status | Waiting for: (1) answers to round-2 questions Q-20…Q-29, (2) BO sign-off of this document (Gate G1) |
| Sources | `docs/00-brief/business-brief.md` · `docs/decisions.md` (DEC-01…DEC-19) |
| Supersedes | `features.md` v0.1 (draft), the open items of `analysis.md` v0.1 |
| Skill | `business-analyst` (Step 7) |

**Rules of this document.** Every statement cites the brief (`brief §…`) or a decision (`DEC-xx`).
`OPEN (Q-xx)` = waiting for the BO; it must be resolved before v1.0. `COULD` items are optional and only proposed
until a DEC approves them. IDs are never renumbered.

---

## 1. Purpose and scope

A simple web application for a public-utilities organization to **inventory field assets, record their data and
location, and follow their current condition** (brief §Overview).

**In scope (v1):** sign-in and user management; asset register (create, edit, archive, view, list); asset
categories; interactive map (location picking, display by status, details, search & filter, nearby-asset warning);
dashboard; Arabic + English UI; desktop + mobile browsers; demo data.

**Out of scope (v1):**
| Item | Decision |
|---|---|
| Self-registration; AD / Nafath sign-in | DEC-01 |
| Extra asset fields (city, district, responsible party) | DEC-03 |
| Mandatory image, multiple images, camera-specific capture | DEC-06 |
| Typed coordinates; lines and polygons | DEC-09 |
| Status history | DEC-11 |
| Archived-assets screen / restore | DEC-12 |
| Place / street search | DEC-14 |
| Business audit-trail screen | DEC-15 |
| Import and export | DEC-16 |
| Offline use and sync | DEC-18 |
| Epics / governance | Manager guidance |

These items are listed in `future-enhancements.md`.

---

## 2. Actors and permissions

| Action | System Admin | Viewer | Source |
|---|---|---|---|
| Sign in / sign out | Yes | Yes | brief §Users, DEC-01 |
| View asset list, details, map | Yes | Yes | brief §Users, DEC-02 |
| Search and filter | Yes | Yes | brief §Users, DEC-02 |
| View dashboard | Yes | **Yes** | DEC-02 |
| Create / edit / archive assets | Yes | No | brief §Asset Management |
| Manage categories | Yes | No | brief §Users, §Categories |
| Create / edit users, change role, deactivate / reactivate | Yes | No | DEC-01 |
| Change own password | OPEN (Q-21) | OPEN (Q-21) | — |

There can be several Admins (DEC-01). Users cannot register themselves (DEC-01).

---

## 3. Data definitions

### 3.1 Asset (exactly the 8 brief fields — DEC-03)
| Field | Required | Rule | Source |
|---|---|---|---|
| Asset number | System | Generated automatically; unique across **all** assets including archived; never editable. Format = engineering decision (no category prefix required). | DEC-04 |
| Asset name | Yes | One free-text field, in the language the user chooses | DEC-05, DEC-06 |
| Category | Yes | Exactly one active category from the managed list | brief §Asset Mgmt, DEC-06 |
| Status | Yes | One of: Good condition (بحالة جيدة) · Needs maintenance (يحتاج إلى صيانة) · Out of service (خارج الخدمة). Current value only. | brief, DEC-11 |
| Location | Yes | One point, picked on the map, inside KSA borders | DEC-09 |
| Image | No | Max one; JPG or PNG; ≤ 5 MB | DEC-06 |
| Notes | No | One free-text field, any language | DEC-05, DEC-06 |
| Registration date | System | Set at creation; never editable; shown as DD/MM/YYYY, Gregorian, Asia/Riyadh | DEC-07, DEC-08 |

Asset life cycle: **Active** → (archive) → **Archived**. Archived assets are kept but are invisible in every list,
map, search, filter and count; they cannot be restored in v1. "Out of service" is a *status* of an active asset,
not archiving (DEC-12).

### 3.2 Category
| Field | Required | Rule | Source |
|---|---|---|---|
| Arabic name | Yes | Uniqueness OPEN (Q-24) | DEC-05 |
| English name | Yes | Uniqueness OPEN (Q-24) | DEC-05 |

Demo categories: light poles (أعمدة الإنارة), trees (الأشجار), guide signs (اللوحات الإرشادية) — not a fixed list
(DEC-13).

### 3.3 User account
| Field | Rule | Source |
|---|---|---|
| Username | Used to sign in | DEC-01 |
| Password | Used to sign in | DEC-01 |
| Role | Admin or Viewer | brief §Users, DEC-01 |
| Status | Active or Deactivated; deactivated users cannot sign in | DEC-01 |
| Other fields (full name, contact, editability of username) | OPEN (Q-20) | — |

---

## 4. Features and functional requirements

| ID | Feature | FRs |
|---|---|---|
| F-01 | Sign-in & user management | FR-001…FR-008 |
| F-02 | Asset management | FR-010…FR-018 |
| F-03 | Category management | FR-020…FR-024 |
| F-04 | Interactive map | FR-030…FR-036 |
| F-05 | Dashboard | FR-040…FR-043 |
| F-06 | Bilingual interface | FR-050, FR-051 |
| F-07 | Responsive web | FR-060 |

### F-01 — Sign-in & user management

**FR-001: MUST — Only signed-in users can use the system; sign-in is by username and password.** (brief §General, DEC-01)
- AC1 Given a visitor who is not signed in, When they open any page, Then they are sent to the sign-in page.
- AC2 Given an active user with a correct username and password, When they sign in, Then they reach the system with the permissions of their role.
- AC3 Given a wrong username or password, When they sign in, Then access is refused with one message that does not say which part was wrong.
- AC4 Given a deactivated user, When they sign in with correct credentials, Then access is refused.
- AC5 Given a signed-in user, When they sign out, Then protected pages are no longer reachable without signing in again.

**FR-002: MUST — A System Admin can use every function.** (brief §Users)
- AC1 Given an Admin, When they open assets, categories, users, map and dashboard, Then all create/edit/archive actions are available.
- AC2 Given valid data, When an Admin performs a management action, Then it succeeds.

**FR-003: MUST — A Viewer can view assets, map, search, filter and the dashboard, and cannot change any data.** (brief §Users, DEC-02)
- AC1 Given a Viewer, When they open the list, map, asset details or dashboard, Then the data is shown.
- AC2 Given a Viewer, When they view any screen, Then no create / edit / archive / user / category management controls are shown.
- AC3 Given a Viewer, When a change request is sent directly to the server, Then it is rejected.

**FR-004: MUST — An Admin can create a user account and assign a role (Admin or Viewer).** (DEC-01)
- AC1 Given an Admin, When they create a user with the required fields and a role, Then the user can sign in with that role.
- AC2 Given an existing username, When an Admin creates another user with it, Then creation is refused.
- AC3 Required fields beyond username, password, role: **OPEN (Q-20)**

**FR-005: MUST — An Admin can edit a user's data and change their role.** (DEC-01)
- AC1 Given a user, When an Admin changes their role and saves, Then the user's permissions follow the new role from their next request.
- AC2 Editable fields: **OPEN (Q-20)**

**FR-006: MUST — An Admin can deactivate and reactivate a user account.** (DEC-01)
- AC1 Given an active user, When an Admin deactivates them, Then the user can no longer sign in.
- AC2 Given a deactivated user, When an Admin reactivates them, Then the user can sign in again.
- AC3 Protection of the last active Admin, and whether an open session ends immediately: **OPEN (Q-22)**

**FR-007: MUST — Passwords can be set and reset.** (DEC-01)
- Who sets / changes / resets passwords: **OPEN (Q-21)** — AC written after the answer.

**FR-008: MUST — There is no self-registration.** (DEC-01)
- AC1 Given the sign-in page, When a visitor looks for a way to create an account, Then none exists.

### F-02 — Asset management

**FR-010: MUST — An Admin can register an asset with name, category, status and location (required) and notes and image (optional).** (brief §Asset Mgmt, DEC-03, DEC-06)
- AC1 Given the new-asset form with name, category, status and location filled, When the Admin saves, Then the asset is created and appears in the list, on the map and in the dashboard counts.
- AC2 Given any required field empty, When the Admin saves, Then nothing is saved and each missing field is indicated.
- AC3 Given no image and no notes, When the Admin saves, Then the asset is created normally.
- AC4 Given the form, When it is shown, Then there is no input for asset number or registration date (system-generated).

**FR-011: MUST — An Admin can edit an asset's name, category, status, location, notes and image.** (brief §Asset Mgmt, DEC-04, DEC-07, DEC-11)
- AC1 Given an asset, When the Admin changes editable fields and saves, Then the new values show in list, map, details and dashboard.
- AC2 Given an asset, When it is edited, Then its number and registration date cannot be changed.
- AC3 Given invalid data, When the Admin saves, Then the change is refused and the previous values remain.
- AC4 Given a status change, When saved, Then only the new current status is kept (no history).
- Two Admins editing the same asset at the same time: **OPEN (Q-28)**

**FR-012: MUST — An Admin can delete (archive) an asset.** (brief §Asset Mgmt, DEC-12)
- AC1 Given an asset, When the Admin chooses delete, Then they must confirm first.
- AC2 Given a confirmed deletion, When list, map, search, filters and dashboard are viewed, Then the asset no longer appears and counts decrease.
- AC3 Given an archived asset, When a new asset is created, Then its number is never reused.
- AC4 Given the system, When any user looks for archived assets, Then no screen shows them (v1).

**FR-013: MUST — Any signed-in user can view an asset's full details.** (brief §Users, §Map)
- AC1 Given an active asset, When a user opens it from the list or the map, Then all 8 fields are shown (image if present).
- AC2 Given an asset without image or notes, When opened, Then the empty fields are shown as empty, not as errors.

**FR-014: MUST — Asset status is one of exactly three values.** (brief §Asset Mgmt, DEC-11)
- AC1 Given the asset form, When the Admin picks a status, Then only Good condition, Needs maintenance and Out of service are offered.
- AC2 Given any other value sent to the server, When saved, Then it is rejected.

**FR-015: MUST — An asset can have one optional image (JPG or PNG, max 5 MB).** (DEC-06)
- AC1 Given a JPG or PNG ≤ 5 MB, When the Admin attaches it, Then it is saved and shown in the asset details.
- AC2 Given another file type, When attached, Then it is refused with a message naming the allowed types.
- AC3 Given an image > 5 MB, When attached, Then it is refused with a message stating the 5 MB limit.
- AC4 Given an asset with an image, When the Admin edits it, Then they can replace or remove the image.

**FR-016: MUST — There is an asset list screen.** (DEC-14)
- AC1 Given active assets, When a user opens the list, Then each row shows at least number, name, category, status and registration date.
- AC2 Given 10,000 assets, When the list is opened, Then it stays usable (paged or progressively loaded).
- AC3 Given a row, When the user selects it, Then the asset details open and the asset can be located on the map.

**FR-017: MUST — The asset number is generated by the system, unique and permanent.** (DEC-04)
- AC1 Given a new asset, When it is saved, Then it receives a number no other asset (active or archived) has or had.
- AC2 Given an existing asset, When anyone tries to change its number (UI or server), Then it is not possible.

**FR-018: MUST — The registration date is set automatically at creation and never changes.** (DEC-07, DEC-08)
- AC1 Given a new asset, When saved, Then its registration date is the creation date in Asia/Riyadh time.
- AC2 Given an asset, When shown, Then the date appears as DD/MM/YYYY (Gregorian).
- AC3 Given an existing asset, When edited, Then the registration date is unchanged.

### F-03 — Category management

**FR-020: MUST — An Admin can add a category with an Arabic and an English name.** (brief §Categories, DEC-05)
- AC1 Given both names, When the Admin saves, Then the category is available in the asset form, filters and dashboard.
- AC2 Given a missing Arabic or English name, When saved, Then it is refused.
- AC3 Duplicate names: **OPEN (Q-24)**

**FR-021: MUST — Every asset belongs to exactly one category.** (brief §Asset Mgmt, DEC-06)
- AC1 Given the asset form, When no category is chosen, Then the asset cannot be saved.

**FR-022: MUST — An Admin can rename a category; its assets stay linked.** (DEC-13)
- AC1 Given a category with assets, When renamed, Then all its assets show the new name in the user's language.

**FR-023: MUST — A category linked to any asset (active or archived) cannot be deleted.** (DEC-13)
- AC1 Given a category with at least one active or archived asset, When the Admin deletes it, Then deletion is refused with a message explaining why.
- AC2 Given a category with no assets at all, When the Admin deletes it (after confirmation), Then it is removed.
- Note (consequence): because archived assets cannot be restored or moved in v1, a category that ever had an asset stays forever. Proposed mitigation "deactivate category": **OPEN (Q-29)**

**FR-024: MUST — The system starts with demo categories: light poles, trees, guide signs.** (DEC-13, DEC-16)
- AC1 Given a fresh installation with demo data, When an Admin opens categories, Then these three exist in AR and EN and can be edited like any other.

### F-04 — Interactive map

**FR-030: MUST — The Admin sets an asset's location by picking one point on the map.** (brief §Map, DEC-09)
- AC1 Given the asset form, When the Admin picks a point on the map, Then that point is stored as the asset location.
- AC2 Given an existing asset, When the Admin moves its point and saves, Then the new location is stored.
- AC3 Given the form, When no point is picked, Then the asset cannot be saved.
- "My location" (GPS) button: **OPEN (Q-26)** — proposed `COULD`.

**FR-036: MUST — A location outside KSA is rejected with the reason shown.** (DEC-09)
- AC1 Given a point outside the Kingdom's borders, When the Admin saves, Then the asset is not saved and the message says the location must be inside Saudi Arabia.
- AC2 Given a point inside the borders, When saved, Then it is accepted.
- AC3 Given a request sent directly to the server with an outside point, When processed, Then it is rejected.

**FR-031: MUST — The map shows all active assets.** (brief §Map, DEC-12)
- AC1 Given active assets, When a user opens the map, Then each is shown at its location; archived assets are not shown.
- AC2 Given 10,000 assets, When the user pans and zooms, Then the map stays responsive (NFR-002).

**FR-032: MUST — Assets are visually distinguished by status.** (brief §Map)
- AC1 Given assets with different statuses, When shown, Then each status has a distinct symbol and a legend explains it.
- AC2 Given a user who cannot distinguish colors, When viewing the map, Then status is still distinguishable (not by color alone).

**FR-033: MUST — Selecting an asset on the map shows its data.** (brief §Map)
- AC1 Given the map, When a user selects an asset, Then number, name, category, status and image (if any) are shown with a link to full details.
- AC2 Given an Admin, Then edit and delete actions are available there; for a Viewer they are not.

**FR-034: MUST — Users can search by asset number or name and filter by category, status and registration-date range; results apply to both list and map.** (brief §Map, DEC-14)
- AC1 Given a search text, When submitted, Then list and map show only matching assets.
- AC2 Given one or more filters, When applied, Then list and map show only assets matching all of them.
- AC3 Given a date range, When applied, Then assets registered from the start date to the end date inclusive (Asia/Riyadh) are shown.
- AC4 Given no match, When searching, Then a clear "no results" message is shown.
- Matching rules (partial, letter-form tolerant): **OPEN (Q-25)**

**FR-035: MUST — When registering an asset, active assets of the same category within 10 m are flagged; the Admin may still save.** (brief §Map, DEC-10)
- AC1 Given an active asset of the same category ≤ 10 m from the chosen point, When the Admin is about to save, Then a warning lists the nearby asset(s) with number, name and distance.
- AC2 Given the warning, When the Admin confirms, Then the asset is saved without asking for a reason.
- AC3 Given only assets of other categories, or archived assets, or assets > 10 m away, When saving, Then no warning appears.
- Also on location edit: **OPEN (Q-23)**

### F-05 — Dashboard

**FR-040: MUST — The dashboard shows the total number of active assets.** (brief §Dashboard, DEC-12)
- AC1 Given N active and M archived assets, When the dashboard opens, Then the total shows N.

**FR-041: MUST — The dashboard shows the number of active assets per category.** (brief §Dashboard)
- AC1 Given assets in several categories, When the dashboard opens, Then each category shows its count and the counts sum to the total.
- AC2 Given a category with no active assets, When shown, Then it appears with 0.

**FR-042: MUST — The dashboard shows the number of active assets per status.** (brief §Dashboard)
- AC1 Given assets in the 3 statuses, When the dashboard opens, Then each status shows its count and the counts sum to the total.
- AC2 Given an asset changes status or is archived, When the dashboard is reopened, Then the counts reflect it.

**FR-043: COULD — PROPOSED — Clicking a dashboard count opens the list and map filtered accordingly.** (**OPEN (Q-27)**)

### F-06 — Bilingual interface

**FR-050: MUST — The whole interface works in Arabic (default) and English; the choice is remembered on the device.** (brief §General, DEC-17)
- AC1 Given a first visit, When the system opens, Then it is in Arabic, right-to-left.
- AC2 Given the language switch, When the user picks English, Then all labels, messages, legend and category names change and the layout becomes left-to-right.
- AC3 Given the user returns on the same device, When they open the system, Then their last language is used.
- AC4 Given user-entered asset names and notes, When the language is switched, Then they are shown as entered (not translated) (DEC-05).

**FR-051: MUST — Dates are Gregorian, shown as DD/MM/YYYY, in Asia/Riyadh time.** (DEC-08)
- AC1 Given any date on any screen, in either language, When shown, Then it follows DD/MM/YYYY.

### F-07 — Responsive web

**FR-060: MUST — The system works in desktop and mobile browsers, with an internet connection.** (brief §General, DEC-18)
- AC1 Given a phone browser, When any screen is opened, Then it is usable without horizontal scrolling.
- AC2 Given a desktop browser, When any screen is opened, Then the extra space is used (e.g. map and panel side by side).
- AC3 Given no connection, When the user acts, Then a clear message says a connection is required.

---

## 5. Non-functional requirements

| ID | Requirement | Source | How it is measured |
|---|---|---|---|
| NFR-001 | Supports at least 50 user accounts and 10,000 assets | brief §General | Test with seeded 10,000 assets and 50 accounts |
| NFR-002 | Map and list stay responsive with 10,000 assets | brief §General | Numeric targets fixed in the Technical Spec (ADR) and measured in QA |
| NFR-003 | Every request authenticated; permissions enforced on the server | brief §General | Permission test case per action and role |
| NFR-004 | Data protection: passwords never stored or shown in plain text; data protected in transit | brief §General | Security review in QA |
| NFR-005 | Simple UX: main tasks in few steps; AR/EN; RTL/LTR | brief §General | Design walkthrough (Phase 02) |
| NFR-006 | Map opens on Saudi Arabia and covers it well | brief §General, DEC-19 | Visual check; ADR on map provider |
| NFR-007 | Runs in current desktop and mobile browsers | brief §General | Browser list fixed in Technical Spec |
| NFR-008 | Technical, security and operational logs exist (no business audit screen) | DEC-15 | Logging design in Technical Spec |
| NFR-009 | Demo data for development, testing and the demo | DEC-16 | Seed script with realistic KSA sample assets |
| NFR-010 | No paid map/GIS service without real need; any cost needs prior BO approval | DEC-19 | ADR lists cost and licence of each choice |
| NFR-011 | Runnable and testable deliverable; no production-hosting constraints | DEC-19 | Run guide in Phase 06 |

---

## 6. Coverage (brief → requirement)

| Brief item | Covered by |
|---|---|
| Inventory assets, record data and location, follow condition | F-02, F-04, FR-014 |
| Admin: manage assets & categories, view all data and indicators | FR-002, F-02, F-03, F-05 |
| Viewer: view, search, map, no editing | FR-003, FR-013, FR-016, FR-034 |
| 8 asset fields | FR-010, FR-013, FR-015, FR-017, FR-018 |
| 3 statuses | FR-014 |
| Admin add / edit / delete | FR-010, FR-011, FR-012 |
| Manage categories (poles, trees, signs) | FR-020…FR-024 |
| Map: set location when registering | FR-030, FR-036 |
| Map: show all assets | FR-031 |
| Map: distinguish by status | FR-032 |
| Map: show data on select | FR-033 |
| Map: search and filter | FR-034 |
| Map: nearby assets to avoid duplicates | FR-035 |
| Dashboard: total / by category / by status | FR-040, FR-041, FR-042 |
| Web application; desktop + mobile | FR-060, NFR-007 |
| Arabic + English | FR-050, FR-051 |
| Used inside KSA | FR-036, NFR-006 |
| 50 users, 10,000 assets | NFR-001, NFR-002 |
| Simple, easy UX | NFR-005 |
| Data protection & permissions | FR-001…FR-008, NFR-003, NFR-004, NFR-008 |

Requirements added from decisions (not in the brief text): FR-004…FR-008 (DEC-01), FR-017 (DEC-04),
FR-018/FR-051 (DEC-07/08), FR-023 (DEC-13), FR-036 (DEC-09), NFR-008…NFR-011 (DEC-15/16/19).

## 7. Open items before v1.0
| Q | Topic | Blocks Design |
|---|---|---|
| Q-20 | User account fields | Yes |
| Q-21 | Password set / change / reset | Yes |
| Q-22 | Protect last active Admin; end session on deactivation | No |
| Q-23 | Nearby warning on location edit | No |
| Q-24 | Category name uniqueness | No |
| Q-25 | Search matching rules | No |
| Q-26 | GPS "my location" button (COULD) | Yes |
| Q-27 | Dashboard drill-down (COULD) | Yes |
| Q-28 | Concurrent edits by two Admins | No |
| Q-29 | Deactivate a category instead of deleting | No |

## 8. Approval
| Version | Date | By | Result |
|---|---|---|---|
| 1.0-RC1 | 2026-12-13 | Business Owner | Pending |
