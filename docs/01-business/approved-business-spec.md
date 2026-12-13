# GeoAssets — Business Specification

| | |
|---|---|
| Version | **1.0** (for BO sign-off) |
| Date | 2026-12-13 |
| Status | All round-1 and round-2 questions answered. Waiting for: BO confirmation of 2 interpretations (§8) + **BO sign-off (Gate G1)** |
| Sources | `docs/00-brief/business-brief.md` · `docs/decisions.md` (DEC-01…DEC-29) |
| Previous | 1.0-RC1 (2026-12-13) — superseded. `features.md` v0.1 and `analysis.md` v0.1 kept as history. |
| Skill | `business-analyst` (Steps 7–8) |

**Rules of this document.** Every statement cites the brief (`brief §…`) or a decision (`DEC-xx`).
FR IDs never change meaning or number; dropped items keep their ID with status `Dropped`.

---

## 1. Scope classes (BO guidance, round 2)

| Class | Meaning | Items |
|---|---|---|
| **Core** | Approved, must be delivered | All MUST FRs: FR-001…FR-036, FR-040…FR-042, FR-050, FR-051, FR-060; NFR-001…NFR-011 |
| **Optional** | Allowed improvement; may be deferred without affecting core completion or design approval | FR-037 GPS "my location" (DEC-26) |
| **Needs study** | Principle approved; solution needs engineering study (alternatives, cost, recommendation) and BO approval before it becomes a requirement | NFR-012 concurrent edits (DEC-28) |
| **Future** | Valuable, not in v1 | FE-01…FE-15 in `future-enhancements.md` |

Also out of scope (not proposals, simply excluded): self-registration (DEC-01), extra asset fields (DEC-03),
place/street search (DEC-14), import/export (DEC-16), offline use (DEC-18), Epics/governance (manager guidance).

---

## 2. Purpose

A simple web application for a public-utilities organization to **inventory field assets, record their data and
location, and follow their current condition** (brief §Overview). Used inside Saudi Arabia, in Arabic and English, on
desktop and mobile browsers, initially by 50 users for 10,000 assets (brief §General).

---

## 3. Actors and permissions

| Action | System Admin | Viewer | Source |
|---|---|---|---|
| Sign in / sign out | Yes | Yes | brief §Users, DEC-01 |
| View asset list, details, map | Yes | Yes | brief §Users, DEC-02 |
| Search and filter | Yes | Yes | brief §Users, DEC-02 |
| View dashboard | Yes | Yes | DEC-02 |
| Create / edit / archive assets | Yes | No | brief §Asset Mgmt |
| Manage categories | Yes | No | brief §Users, §Categories |
| Create users; edit full name & role; deactivate / reactivate; reset password — **of other users** | Yes | No | DEC-01, DEC-20…22 |
| Deactivate own account or change own role | **No** | No | DEC-22 |
| Change own password (self-service) | No (FE-13) | No (FE-13) | DEC-21 |

Rules: several Admins allowed; at least one active Admin at all times; no self-registration; user accounts are never
deleted (DEC-01, DEC-22). Permission or status changes apply from the user's **first protected request** after
the change; no real-time push needed (DEC-22).

---

## 4. Data definitions

### 4.1 Asset — exactly the 8 brief fields (DEC-03)
| Field | Required | Rule | Source |
|---|---|---|---|
| Asset number | System | Generated automatically; unique across all assets incl. archived; never editable; format = engineering decision | DEC-04 |
| Asset name | Yes | Single free-text field, any language; **may repeat** across assets | DEC-05, DEC-06, DEC-24 |
| Category | Yes | Exactly one category | brief, DEC-06 |
| Status | Yes | Good condition (بحالة جيدة) · Needs maintenance (يحتاج إلى صيانة) · Out of service (خارج الخدمة); current value only | brief, DEC-11 |
| Location | Yes | One point picked on the map, inside KSA | DEC-09 |
| Image | No | Max one; JPG or PNG; ≤ 5 MB | DEC-06 |
| Notes | No | Single free-text field, any language | DEC-05, DEC-06 |
| Registration date | System | Set at creation, never editable; Gregorian, DD/MM/YYYY, Asia/Riyadh | DEC-07, DEC-08 |

Life cycle: **Active → Archived** (by "delete"). Archived = kept, invisible everywhere, not restorable in v1.
"Out of service" is a status of an active asset, not archiving (DEC-12).

### 4.2 Category
| Field | Required | Rule | Source |
|---|---|---|---|
| Arabic name | Yes | Unique among categories (exact text) | DEC-05, DEC-24 |
| English name | Yes | Unique among categories, case-insensitive | DEC-05, DEC-24 |

Cannot be deleted while linked to any active or archived asset; can be renamed (DEC-13, DEC-29).
Demo data: light poles (أعمدة الإنارة), trees (الأشجار), guide signs (اللوحات الإرشادية) — not a fixed list (DEC-13).

### 4.3 User account
| Field | Rule | Source |
|---|---|---|
| Username | Required; unique case-insensitive; not editable after creation | DEC-20 |
| Full name | Required | DEC-20 |
| Role | Admin or Viewer | DEC-01, DEC-20 |
| Status | Active or Deactivated | DEC-20, DEC-22 |
| Password | Set by Admin at creation; reset by Admin; case-sensitive; storage and policy = engineering decision | DEC-21 |

No email and no mobile number are stored (DEC-20).

---

## 5. Features and functional requirements

| ID | Feature | FRs |
|---|---|---|
| F-01 | Sign-in & user management | FR-001…FR-009 |
| F-02 | Asset management | FR-010…FR-018 |
| F-03 | Category management | FR-020…FR-024 |
| F-04 | Interactive map | FR-030…FR-037 |
| F-05 | Dashboard | FR-040…FR-043 |
| F-06 | Bilingual interface | FR-050, FR-051 |
| F-07 | Responsive web | FR-060 |

### F-01 — Sign-in & user management

**FR-001: MUST — Only signed-in users can use the system; sign-in is by username and password.** (brief §General, DEC-01, DEC-20, DEC-21)
- AC1 Given a visitor who is not signed in, When they open any page, Then they are sent to the sign-in page.
- AC2 Given an active user, When they sign in with their username in any letter case and the exact password, Then they enter with their role's permissions.
- AC3 Given a correct username and a password differing only in letter case, When they sign in, Then access is refused.
- AC4 Given a wrong username or password, When they sign in, Then access is refused with one message that does not say which part was wrong.
- AC5 Given a signed-in user, When they sign out, Then protected pages require signing in again.

**FR-002: MUST — A System Admin can use every management function.** (brief §Users)
- AC1 Given an Admin, When they open assets, categories, users, map and dashboard, Then all management actions allowed by this spec are available.
- AC2 Given valid data, When an Admin performs a management action, Then it succeeds.

**FR-003: MUST — A Viewer can view assets, map, search, filter and the dashboard, and cannot change any data.** (brief §Users, DEC-02)
- AC1 Given a Viewer, When they open the list, map, asset details or dashboard, Then the data is shown.
- AC2 Given a Viewer, When they view any screen, Then no asset, category or user management controls are shown.
- AC3 Given a Viewer, When a change request is sent directly to the server, Then it is rejected.

**FR-004: MUST — An Admin can create a user with username, full name, role and initial password.** (DEC-01, DEC-20, DEC-21)
- AC1 Given all four values, When the Admin saves, Then the account is created as Active and the user can sign in with that role.
- AC2 Given a username that already exists in any letter case (e.g. `Ali` vs `ali`), When the Admin saves, Then creation is refused.
- AC3 Given a missing username, full name, role or password, When the Admin saves, Then creation is refused and the field is indicated.
- AC4 Given the form, When shown, Then there is no email or mobile field.

**FR-005: MUST — An Admin can edit another user's full name and role; the username cannot be changed.** (DEC-01, DEC-20, DEC-22)
- AC1 Given another user, When the Admin changes the full name or role and saves, Then the change is stored.
- AC2 Given a role change, When that user makes their next protected request, Then the new role's permissions apply (no sign-out needed, no push needed).
- AC3 Given any user, When edited, Then the username cannot be changed.
- AC4 Given the Admin's own account, When they try to change their own role (UI or server), Then it is refused.

**FR-006: MUST — An Admin can deactivate and reactivate other users' accounts; at least one active Admin always remains.** (DEC-01, DEC-22)
- AC1 Given another active user, When the Admin deactivates them, Then that user cannot sign in.
- AC2 Given a deactivated user with an open session, When they make their next protected request, Then it is refused, the session ends and they are sent to the sign-in page.
- AC3 Given a deactivated user, When the Admin reactivates them, Then they can sign in again.
- AC4 Given the Admin's own account, When they try to deactivate it (UI or server), Then it is refused.
- AC5 Given any action that would leave no active Admin, When attempted, Then it is refused with a message explaining why.

**FR-007: MUST — An Admin sets a user's password at creation and can reset it; passwords are case-sensitive.** (DEC-21)
- AC1 Given another user, When the Admin sets a new password, Then the old password stops working and the new one works.
- AC2 Given the sign-in page, When a user looks for "forgot password", email or SMS recovery, Then none exists.
- AC3 Given any user, When they look for a way to change their own password, Then none exists in v1 (FE-13).
- AC4 Password storage and policy: defined in the Technical Spec (DEC-21) — passwords are never shown or stored readable (NFR-004).

**FR-008: MUST — There is no self-registration.** (DEC-01)
- AC1 Given the sign-in page, When a visitor looks for a way to create an account, Then none exists.

**FR-009: MUST — User accounts are never deleted, only deactivated.** (DEC-22)
- AC1 Given the user management screen, When an Admin looks for delete, Then only deactivate / reactivate exist.

### F-02 — Asset management

**FR-010: MUST — An Admin can register an asset with name, category, status and location (required) and notes and image (optional).** (brief §Asset Mgmt, DEC-03, DEC-06, DEC-24)
- AC1 Given name, category, status and location, When the Admin saves, Then the asset is created and appears in list, map and dashboard counts.
- AC2 Given any required field empty, When the Admin saves, Then nothing is saved and each missing field is indicated.
- AC3 Given no image and no notes, When the Admin saves, Then the asset is created normally.
- AC4 Given the form, When shown, Then there is no input for asset number or registration date.
- AC5 Given an asset name already used by another asset, When the Admin saves, Then it is accepted.

**FR-011: MUST — An Admin can edit an asset's name, category, status, location, notes and image.** (brief §Asset Mgmt, DEC-04, DEC-07, DEC-11)
- AC1 Given an asset, When the Admin changes editable fields and saves, Then the new values show in list, map, details and dashboard.
- AC2 Given an asset, When edited, Then its number and registration date cannot be changed.
- AC3 Given invalid data, When the Admin saves, Then the change is refused and the previous values remain.
- AC4 Given a status change, When saved, Then only the new current status is kept (no history).
- Concurrent edits by two Admins: see NFR-012 (needs study).

**FR-012: MUST — An Admin can delete (archive) an asset.** (brief §Asset Mgmt, DEC-12)
- AC1 Given an asset, When the Admin chooses delete, Then they must confirm first.
- AC2 Given a confirmed deletion, When list, map, search, filters and dashboard are viewed, Then the asset no longer appears and counts decrease.
- AC3 Given an archived asset, When new assets are created, Then its number is never reused.
- AC4 Given any user, When looking for archived assets, Then no screen shows them (FE-09).

**FR-013: MUST — Any signed-in user can view an asset's full details.** (brief §Users, §Map)
- AC1 Given an active asset, When a user opens it from the list or the map, Then all 8 fields are shown (image if present).
- AC2 Given an asset without image or notes, When opened, Then those fields are shown as empty, not as errors.

**FR-014: MUST — Asset status is one of exactly three values.** (brief §Asset Mgmt, DEC-11)
- AC1 Given the asset form, When the Admin picks a status, Then only Good condition, Needs maintenance and Out of service are offered.
- AC2 Given any other value sent to the server, When saved, Then it is rejected.

**FR-015: MUST — An asset can have one optional image (JPG or PNG, max 5 MB).** (DEC-06)
- AC1 Given a JPG or PNG ≤ 5 MB, When attached, Then it is saved and shown in the asset details.
- AC2 Given another file type, When attached, Then it is refused with a message naming the allowed types.
- AC3 Given an image > 5 MB, When attached, Then it is refused with a message stating the 5 MB limit.
- AC4 Given an asset with an image, When the Admin edits it, Then they can replace or remove the image.

**FR-016: MUST — There is an asset list screen.** (DEC-14)
- AC1 Given active assets, When a user opens the list, Then each row shows at least number, name, category, status and registration date.
- AC2 Given 10,000 assets, When the list is opened, Then it stays usable (paged or progressively loaded).
- AC3 Given a row, When the user selects it, Then the asset details open and the asset can be located on the map.

**FR-017: MUST — The asset number is generated by the system, unique and permanent.** (DEC-04)
- AC1 Given a new asset, When saved, Then it receives a number no other asset (active or archived) has or had.
- AC2 Given an existing asset, When anyone tries to change its number (UI or server), Then it is not possible.

**FR-018: MUST — The registration date is set automatically at creation and never changes.** (DEC-07, DEC-08)
- AC1 Given a new asset, When saved, Then its registration date is the creation date in Asia/Riyadh time.
- AC2 Given an asset, When shown, Then the date appears as DD/MM/YYYY (Gregorian).
- AC3 Given an existing asset, When edited, Then the registration date is unchanged.

### F-03 — Category management

**FR-020: MUST — An Admin can add a category with a unique Arabic name and a unique English name.** (brief §Categories, DEC-05, DEC-24)
- AC1 Given both names, unused, When the Admin saves, Then the category is available in the asset form, filters and dashboard.
- AC2 Given a missing Arabic or English name, When saved, Then it is refused.
- AC3 Given an Arabic name identical to an existing category's Arabic name, When saved, Then it is refused.
- AC4 Given an English name equal to an existing one ignoring letter case (e.g. `Trees` vs `trees`), When saved, Then it is refused.
- AC5 Given an Arabic name that differs from an existing one only in letter form (e.g. أ vs ا), When saved, Then it is accepted (search tolerance does not apply to uniqueness — DEC-25).

**FR-021: MUST — Every asset belongs to exactly one category.** (brief §Asset Mgmt, DEC-06)
- AC1 Given the asset form, When no category is chosen, Then the asset cannot be saved.

**FR-022: MUST — An Admin can rename a category; uniqueness is re-checked and its assets stay linked.** (DEC-13, DEC-24)
- AC1 Given a category with assets, When renamed, Then all its assets show the new name in the user's language.
- AC2 Given a new name that breaks FR-020 uniqueness, When saved, Then the rename is refused.

**FR-023: MUST — A category linked to any asset (active or archived) cannot be deleted.** (DEC-13, DEC-29)
- AC1 Given a category with at least one active or archived asset, When the Admin deletes it, Then deletion is refused with a message explaining why.
- AC2 Given a category with no assets at all, When the Admin deletes it (after confirmation), Then it is removed.
- Note: a category that ever had an asset therefore stays permanently; deactivation is FE-15.

**FR-024: MUST — The system starts with demo categories: light poles, trees, guide signs.** (DEC-13, DEC-16)
- AC1 Given a fresh installation with demo data, When an Admin opens categories, Then these three exist in AR and EN and can be edited like any other.

### F-04 — Interactive map

**FR-030: MUST — The Admin sets an asset's location by picking one point on the map.** (brief §Map, DEC-09)
- AC1 Given the asset form, When the Admin picks a point on the map, Then that point is stored as the asset location.
- AC2 Given an existing asset, When the Admin moves its point and saves, Then the new location is stored.
- AC3 Given the form, When no point is picked, Then the asset cannot be saved.

**FR-031: MUST — The map shows all active assets.** (brief §Map, DEC-12)
- AC1 Given active assets, When a user opens the map, Then each is shown at its location; archived assets are not shown.
- AC2 Given 10,000 assets, When the user pans and zooms, Then the map stays responsive (NFR-002).

**FR-032: MUST — Assets are visually distinguished by status.** (brief §Map)
- AC1 Given assets with different statuses, When shown, Then each status has a distinct symbol and a legend explains it.
- AC2 Given a user who cannot distinguish colors, When viewing the map, Then status is still distinguishable (not by color alone).

**FR-033: MUST — Selecting an asset on the map shows its data.** (brief §Map)
- AC1 Given the map, When a user selects an asset, Then number, name, category, status and image (if any) are shown with a link to full details.
- AC2 Given an Admin, Then edit and delete actions are available there; for a Viewer they are not.

**FR-034: MUST — Search by part of the asset number or name, and filter by category, status and registration-date range; results apply to both list and map.** (brief §Map, DEC-14, DEC-25)
- AC1 Given part of a number or name, When searched, Then list and map show only matching assets.
- AC2 Given English text in any letter case, When searched, Then matching is case-insensitive.
- AC3 Given Arabic text using أ/إ/آ/ا, ة/ه or ى/ي differently from the stored name (e.g. "انارة" vs "إنارة"), When searched, Then the asset is found.
- AC4 Given text with or without diacritics, When searched, Then matching follows §8 item C-1 (interpretation to confirm).
- AC5 Given one or more filters (category, status, date from–to inclusive, Asia/Riyadh), When applied, Then list and map show only assets matching all of them; stored and displayed names are unchanged.
- AC6 Given no match, When searching, Then a clear "no results" message is shown.

**FR-035: MUST — A nearby-asset warning is shown when creating an asset, or changing an asset's location or category.** (brief §Map, DEC-10, DEC-23)
- AC1 Given an active asset of the same category ≤ 10 m from the point, When the Admin is about to save a new asset, Then a warning lists the nearby asset(s) with number, name and distance.
- AC2 Given an existing asset whose location **or category** is changed, When saving, Then the same check runs, excluding the asset itself.
- AC3 Given the warning, When the Admin confirms, Then the asset is saved without asking for a reason.
- AC4 Given only assets of other categories, archived assets, or assets > 10 m away, When saving, Then no warning appears.
- AC5 Given an edit that changes neither location nor category, When saving, Then no check runs.

**FR-036: MUST — A location outside KSA is rejected with the reason shown.** (DEC-09)
- AC1 Given a point outside the Kingdom's borders, When the Admin saves, Then the asset is not saved and the message says the location must be inside Saudi Arabia.
- AC2 Given a point inside the borders, When saved, Then it is accepted.
- AC3 Given a request sent directly to the server with an outside point, When processed, Then it is rejected.
- Border definition (land / territorial waters, dataset) = engineering decision (ADR).

**FR-037: COULD — "My location" button moves the map to the user's position.** (DEC-26) — *Optional; may be deferred without affecting core completion or design approval.*
- AC1 Given the asset form on a device that allows location, When the user taps "my location", Then the map centres on their position.
- AC2 Given the map centred there, When the user picks or adjusts the point, Then the picked point (not the device position) is saved.
- AC3 Given the user refuses location permission or it is unavailable, When registering, Then registration works normally by picking on the map.

### F-05 — Dashboard

**FR-040: MUST — The dashboard shows the total number of active assets.** (brief §Dashboard, DEC-02, DEC-12)
- AC1 Given N active and M archived assets, When the dashboard opens, Then the total shows N.

**FR-041: MUST — The dashboard shows the number of active assets per category.** (brief §Dashboard)
- AC1 Given assets in several categories, When the dashboard opens, Then each category shows its count and the counts sum to the total.
- AC2 Given a category with no active assets, When shown, Then it appears with 0.

**FR-042: MUST — The dashboard shows the number of active assets per status.** (brief §Dashboard)
- AC1 Given assets in the 3 statuses, When the dashboard opens, Then each status shows its count and the counts sum to the total.
- AC2 Given an asset changes status or is archived, When the dashboard is reopened, Then the counts reflect it.

**FR-043: Dropped** — Dashboard drill-down. Reason: DEC-27 (counts only in v1) → FE-14.

### F-06 — Bilingual interface

**FR-050: MUST — The interface works in Arabic (default) and English; the choice is remembered on the device.** (brief §General, DEC-17)
- AC1 Given a first visit, When the system opens, Then it is in Arabic, right-to-left.
- AC2 Given the language switch, When the user picks English, Then labels, messages, legend and category names change and the layout becomes left-to-right.
- AC3 Given the user returns on the same device, When they open the system, Then their last language is used.
- AC4 Given asset names and notes, When the language is switched, Then they are shown as entered (not translated) (DEC-05).

**FR-051: MUST — Dates are Gregorian, shown as DD/MM/YYYY, in Asia/Riyadh time.** (DEC-08)
- AC1 Given any date on any screen, in either language, When shown, Then it follows DD/MM/YYYY.

### F-07 — Responsive web

**FR-060: MUST — The system works in desktop and mobile browsers, with an internet connection.** (brief §General, DEC-18)
- AC1 Given a phone browser, When any screen is opened, Then it is usable without horizontal scrolling.
- AC2 Given a desktop browser, When any screen is opened, Then the extra space is used (e.g. map and panel side by side).
- AC3 Given no connection, When the user acts, Then a clear message says a connection is required.

---

## 6. Non-functional requirements

| ID | Requirement | Class | Source | How it is measured |
|---|---|---|---|---|
| NFR-001 | Supports at least 50 user accounts and 10,000 assets | Core | brief §General | Test with seeded 10,000 assets and 50 accounts |
| NFR-002 | Map and list stay responsive with 10,000 assets | Core | brief §General | Numeric targets fixed in the Technical Spec (ADR), measured in QA |
| NFR-003 | Every protected request authenticated and authorized on the server, using the user's **current** status and role | Core | brief §General, DEC-22 | Permission test per action and role, incl. after deactivation / role change |
| NFR-004 | Data protection: passwords never stored or shown readable; data protected in transit; storage and password policy per Technical Spec | Core | brief §General, DEC-21 | Security review in QA |
| NFR-005 | Simple UX: main tasks in few steps; AR/EN; RTL/LTR | Core | brief §General | Design walkthrough (Phase 02) |
| NFR-006 | Map opens on Saudi Arabia and covers it well | Core | brief §General, DEC-19 | Visual check; ADR on map provider |
| NFR-007 | Runs in current desktop and mobile browsers | Core | brief §General | Browser list fixed in Technical Spec |
| NFR-008 | Technical, security and operational logs exist (no business audit screen) | Core | DEC-15 | Logging design in Technical Spec |
| NFR-009 | Demo data for development, testing and the demo | Core | DEC-16 | Seed with realistic KSA sample assets |
| NFR-010 | No paid map/GIS service without real need; any cost needs prior BO approval | Core | DEC-19 | ADR lists cost and licence of each option |
| NFR-011 | Runnable and testable deliverable; no production-hosting constraints | Core | DEC-19 | Run guide in Phase 06 |
| NFR-012 | No user's change is lost silently when two users edit the same record | **Needs study** | DEC-28 | Phase 03: ADR with alternatives, cost, recommendation → BO approval → then becomes a requirement with AC |

---

## 7. Coverage (brief → requirement)

| Brief item | Covered by |
|---|---|
| Inventory assets, record data and location, follow condition | F-02, F-04, FR-014 |
| Admin: manage assets & categories, view all data and indicators | FR-002, F-02, F-03, F-05 |
| Viewer: view, search, map, no editing | FR-003, FR-013, FR-016, FR-034 |
| 8 asset fields | FR-010, FR-013, FR-015, FR-017, FR-018 |
| 3 statuses | FR-014 |
| Admin add / edit / delete | FR-010, FR-011, FR-012 |
| Manage categories (poles, trees, signs) | FR-020…FR-024 |
| Map: set location when registering | FR-030, FR-036 (FR-037 optional) |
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
| Data protection & permissions | FR-001…FR-009, NFR-003, NFR-004, NFR-008, NFR-012 |

Added from decisions (not in the brief text): FR-004…FR-009 (DEC-01, 20–22), FR-017 (DEC-04), FR-018/FR-051
(DEC-07/08), FR-022/FR-023 (DEC-13/24), FR-036 (DEC-09), FR-037 (DEC-26), NFR-008…NFR-012 (DEC-15/16/19/28).

---

## 8. Interpretations to confirm with the sign-off

Two points in the round-2 answers can be read in more than one way. We state how we read them; the BO confirms or
corrects them together with the sign-off.

| ID | Decision | Text | Our reading | Why it matters |
|---|---|---|---|---|
| C-1 | DEC-25 | «مراعاة التشكيل في مطابقة البحث» | Diacritics are **ignored** when matching: «مُضيء» and «مضيء» find each other. | The opposite reading (diacritics must match exactly) would make most searches fail, because users rarely type diacritics. |
| C-2 | DEC-21 + DEC-22 | Admin resets passwords; Admin cannot change own role / status | The Admin resets passwords of **other** users only. An Admin who forgets their password is reset by another Admin. | Resetting one's own password from the admin screen would be the "self-service change" that DEC-21 left for the future (FE-13). Consequence: with only one Admin, a forgotten Admin password needs technical help — so we suggest keeping at least two Admin accounts in operation. |

---

## 9. Approval

| Version | Date | By | Result |
|---|---|---|---|
| 1.0-RC1 | 2026-12-13 | — | Superseded after round-2 answers |
| 1.0 | 2026-12-13 | Business Owner | **Pending sign-off** (+ confirm C-1, C-2) |
