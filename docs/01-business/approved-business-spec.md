# GeoAssets — Business Specification

| | |
|---|---|
| Version | **1.3 — APPROVED (G1 v1.2 + BO decisions DEC-48…50, 2026-12-14)** |
| Date | 2026-12-13 |
| Status | **Approved by the BO — Gate G1.** Changes from now on only through change requests (`CR-xx`, methodology §5). |
| Sources | `docs/00-brief/business-brief.md` · `docs/decisions.md` (DEC-01…DEC-42) |
| Previous | 1.1 → 1.2: user/category field limits, blank-value rule BR-19, scalability NFR-015 (DEC-41, DEC-42). Full history in §11. |
| Skill | `business-analyst` |

**How to read this document.**
- Every statement cites the brief (`brief §…`) or a decision (`DEC-xx`).
- A **Business Rule (BR)** is written once in §5. Every requirement lists the rules it must respect (`Rules:`).
  A rule shared by several features is still one row, with all the features and FRs it applies to.
- Acceptance criteria (AC) cover the requirement's normal path, its rules and its edge cases — as many as needed,
  no fixed number. Every BR is covered by at least one AC (§8).
- IDs never change meaning or number. Dropped items keep their ID with status `Dropped`.

---

## 1. Scope classes

| Class | Meaning | Items |
|---|---|---|
| **Core** | Approved, must be delivered | All MUST FRs: FR-001…FR-036, FR-040…FR-042, FR-050, FR-051, FR-060; NFR-001…NFR-011, NFR-013…NFR-015 |
| **Optional** | Allowed improvement; may be deferred without affecting core completion or design approval | FR-037 GPS "my location" (DEC-26) |
| **Needs study** | Principle approved; solution needs engineering study (alternatives, cost, recommendation) and BO approval before it becomes a requirement | none left — NFR-012 became Core by DEC-48 |
| **Future** | Valuable, not in v1 | FE-01…FE-15 in `future-enhancements.md` |

Also excluded (not proposals): self-registration (DEC-01), extra asset fields (DEC-03), place/street search
(DEC-14), import/export (DEC-16), offline use (DEC-18), Epics/governance (manager guidance).

---

## 2. Purpose

A simple web application for a public-utilities organization to **inventory field assets, record their data and
location, and follow their current condition** (brief §Overview). Used inside Saudi Arabia, in Arabic and English, on
desktop and mobile browsers. Initial volume: 50 user accounts and 10,000 assets; the core architecture must scale to
250 accounts and 50,000 assets without redesign — neither figure is a maximum (brief §General, DEC-36, DEC-42).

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
| Create users; edit full name & role; deactivate / reactivate; reset password — **of other users** | Yes | No | DEC-01, DEC-20…22, DEC-40 |
| Deactivate own account, change own role, reset own password | **No** | No | DEC-22, DEC-40 |
| Change own password (self-service) | No (FE-13) | No (FE-13) | DEC-21 |

---

## 4. Data definitions

### 4.1 Asset — exactly the 8 brief fields (DEC-03)
| Field | Required | Limits / format | Rules |
|---|---|---|---|
| Asset number | System | Format = engineering decision | BR-06 |
| Asset name | Yes | 1–100 characters, any language, may repeat | BR-08, BR-17, BR-19 |
| Category | Yes | Exactly one category | BR-08 |
| Status | Yes | Good condition (بحالة جيدة) · Needs maintenance (يحتاج إلى صيانة) · Out of service (خارج الخدمة) | BR-09 |
| Location | Yes | One point inside KSA | BR-11 |
| Image | No | One; JPG or PNG; ≤ 5 MB | BR-10 |
| Notes | No | 0–1,000 characters, any language | BR-08, BR-17 |
| Registration date | System | Gregorian, DD/MM/YYYY, Asia/Riyadh | BR-07 |

Life cycle: **Active → Archived** (by "delete"), see BR-12. "Out of service" is a status, not archiving (DEC-12).

### 4.2 Category
| Field | Required | Limits | Rules |
|---|---|---|---|
| Arabic name | Yes | 1–50 characters | BR-14, BR-19 |
| English name | Yes | 1–50 characters | BR-14, BR-19 |

Demo data: light poles (أعمدة الإنارة), trees (الأشجار), guide signs (اللوحات الإرشادية) — not a fixed list (DEC-13).

### 4.3 User account
| Field | Required | Limits | Rules |
|---|---|---|---|
| Username | Yes | 3–30 characters: Latin letters, digits, `.` `_` `-` | BR-05, BR-19 |
| Full name | Yes | 1–100 characters, any language | BR-19 |
| Role | Yes | Admin or Viewer | BR-01 |
| Status | System | Active (on creation) or Deactivated | BR-03, BR-04 |
| Password | Yes | Case-sensitive; strength policy and storage = engineering decision (DEC-21) | BR-05 |

No email and no mobile number are stored (DEC-20).

---

## 5. Business rules

| ID | Rule | Source | Features | Applies to |
|---|---|---|---|---|
| BR-01 | Two roles. **Admin**: all management. **Viewer**: view, search, filter, map, dashboard — never changes data. | brief §Users, DEC-02 | F-01…F-05 | FR-002, FR-003 and every management FR |
| BR-02 | Every protected request is checked on the server against the user's **current** status and role; changes apply from the next protected request (no push). | brief §General, DEC-22 | F-01…F-05 | FR-001, FR-003, FR-005, FR-006, NFR-003 |
| BR-03 | At least one active Admin at all times. An Admin cannot deactivate, change the role of, or reset the password of **their own** account. | DEC-22, DEC-40 | F-01 | FR-005, FR-006, FR-007 |
| BR-04 | User accounts are never deleted — only deactivated / reactivated. No self-registration. | DEC-01, DEC-22 | F-01 | FR-006, FR-008, FR-009 |
| BR-05 | Username: 3–30 characters (Latin letters, digits, `.` `_` `-`), unique ignoring letter case, cannot be changed. Passwords are case-sensitive and set / reset only by an Admin. | DEC-20, DEC-21, DEC-41 | F-01 | FR-001, FR-004, FR-005, FR-007 |
| BR-06 | Asset number is generated by the system, unique across all assets including archived, never reused, never editable. | DEC-04 | F-02 | FR-010, FR-011, FR-012, FR-017 |
| BR-07 | Registration date is set at creation and never changes. All dates: Gregorian, DD/MM/YYYY, Asia/Riyadh. | DEC-07, DEC-08 | F-02, F-04, F-06 | FR-018, FR-034, FR-051 |
| BR-08 | Required asset fields: name, category, status, location. Name 1–100 characters; notes ≤ 1,000 (blank values: BR-19). | DEC-06, DEC-30, DEC-31 | F-02 | FR-010, FR-011, FR-021 |
| BR-09 | Status is exactly one of 3 values; only the current value is kept. | brief, DEC-11 | F-02, F-04, F-05 | FR-014, FR-032, FR-042 |
| BR-10 | Image is optional; at most one; JPG or PNG; ≤ 5 MB. Hidden data in the image (e.g. location, device) is removed when it is saved; orientation and adequate quality are kept. | DEC-06, DEC-50 | F-02 | FR-015 |
| BR-11 | Location is one point, picked on the map, inside Saudi Arabia; otherwise rejected with the reason. | DEC-09 | F-02, F-04 | FR-030, FR-036 |
| BR-12 | "Delete" archives the asset: kept in storage, excluded from list, map, search, filter and dashboard, not restorable in v1, number stays reserved. | DEC-12 | F-02, F-04, F-05 | FR-012, FR-016, FR-031, FR-034, FR-035, FR-040…FR-042 |
| BR-13 | Nearby check: on create, location change or category change; active assets of the same category within 10 m, excluding the asset itself; warning only — the Admin may save without a reason. | DEC-10, DEC-23 | F-04 | FR-035 |
| BR-14 | Category needs an Arabic and an English name, 1–50 characters each. Arabic name unique (exact text); English name unique ignoring letter case; checked on add and rename. Search tolerance does **not** apply here. | DEC-05, DEC-24, DEC-25, DEC-41 | F-03 | FR-020, FR-022 |
| BR-15 | A category linked to any asset (active or archived) cannot be deleted. | DEC-13, DEC-29 | F-03 | FR-023 |
| BR-16 | Search: partial match on number or name; English case-insensitive; Arabic أ/إ/آ/ا, ة/ه, ى/ي treated as equal; diacritics ignored. Affects matching only — stored and displayed text is unchanged. | DEC-25, DEC-39 | F-04 | FR-034 |
| BR-17 | Asset names may repeat. Spaces at the start and end of a name (asset name, full name, username, category names) are removed before validation, duplicate check and saving; inner spaces are kept; passwords are never changed. Otherwise names and notes are stored and shown exactly as entered, never translated. | DEC-05, DEC-24, DEC-49 | F-01…F-03, F-06 | FR-004, FR-005, FR-010, FR-011, FR-020, FR-022, FR-050 |
| BR-18 | Interface language: Arabic by default; user's choice remembered on the device. | DEC-17 | F-06 | FR-050 |
| BR-19 | Every mandatory field rejects empty values and values made only of spaces. | DEC-41 | F-01, F-02, F-03 | FR-004, FR-005, FR-010, FR-011, FR-020, FR-022 |

---

## 6. Features and functional requirements

| ID | Feature | FRs | Done when (summary — full Definition of Done in `methodology.md` §3) |
|---|---|---|---|
| F-01 | Sign-in & user management | FR-001…FR-009 | All its FRs' mandatory TCs pass, BR-01…05 verified, no open P0/P1 |
| F-02 | Asset management | FR-010…FR-018 | Same rule |
| F-03 | Category management | FR-020…FR-024 | Same rule |
| F-04 | Interactive map | FR-030…FR-037 | Same rule (FR-037 optional — does not block) |
| F-05 | Dashboard | FR-040…FR-043 | Same rule |
| F-06 | Bilingual interface | FR-050, FR-051 | Same rule |
| F-07 | Responsive web | FR-060 | Same rule |

### F-01 — Sign-in & user management

**FR-001: MUST — Only signed-in users can use the system; sign-in is by username and password.** (brief §General, DEC-01) — Rules: BR-02, BR-05
- AC1 Given a visitor who is not signed in, When they open any page, Then they are sent to the sign-in page.
- AC2 Given an active user, When they sign in with their username in any letter case and the exact password, Then they enter with their role's permissions.
- AC3 Given a correct username and a password differing only in letter case, When they sign in, Then access is refused.
- AC4 Given a wrong username or password, When they sign in, Then access is refused with one message that does not say which part was wrong.
- AC5 Given a signed-in user, When they sign out, Then protected pages require signing in again.

**FR-002: MUST — A System Admin can use every management function.** (brief §Users) — Rules: BR-01
- AC1 Given an Admin, When they open assets, categories, users, map and dashboard, Then every management action allowed by this spec is available.

**FR-003: MUST — A Viewer can view assets, map, search, filter and the dashboard, and cannot change any data.** (brief §Users, DEC-02) — Rules: BR-01, BR-02
- AC1 Given a Viewer, When they open the list, map, asset details or dashboard, Then the data is shown.
- AC2 Given a Viewer, When they view any screen, Then no asset, category or user management controls are shown.
- AC3 Given a Viewer, When they open the address of a management page directly, Then access is refused.
- AC4 Given a Viewer, When a change request is sent directly to the server, Then it is rejected.

**FR-004: MUST — An Admin can create a user with username, full name, role and initial password.** (DEC-01, DEC-20, DEC-21, DEC-41) — Rules: BR-05, BR-19
- AC1 Given valid values, When the Admin saves, Then the account is created as Active and the user can sign in with that role.
- AC2 Given a username that already exists in any letter case (`Ali` vs `ali`), When the Admin saves, Then creation is refused.
- AC3 Given a missing value, a value of only spaces, or a full name of 101 characters, When the Admin saves, Then creation is refused and the field is indicated.
- AC4 Given the form, When shown, Then there is no email or mobile field.
- AC5 Given a username of 3 or of 30 characters using Latin letters, digits, `.` `_` `-`, When saved, Then it is accepted.
- AC6 Given a username of 2 or 31 characters, or containing any other character (Arabic letter, space, `@`), When saved, Then it is refused with the rule shown.

**FR-005: MUST — An Admin can edit another user's full name and role; the username cannot be changed.** (DEC-20, DEC-22) — Rules: BR-02, BR-03, BR-05, BR-19
- AC1 Given another user, When the Admin changes the full name or role and saves, Then the change is stored.
- AC2 Given a role change, When that user makes their next protected request, Then the new role's permissions apply.
- AC3 Given any user, When edited, Then the username cannot be changed.
- AC4 Given the Admin's own account, When they try to change their own role (UI or server), Then it is refused.
- AC5 Given a full name that is empty, only spaces or 101 characters, When saved, Then the change is refused and the previous value remains.

**FR-006: MUST — An Admin can deactivate and reactivate other users' accounts.** (DEC-01, DEC-22) — Rules: BR-02, BR-03, BR-04
- AC1 Given another active user, When the Admin deactivates them, Then that user cannot sign in.
- AC2 Given a deactivated user with an open session, When they make their next protected request, Then it is refused, the session ends and they are sent to the sign-in page.
- AC3 Given a deactivated user, When the Admin reactivates them, Then they can sign in again with their existing password.
- AC4 Given the Admin's own account, When they try to deactivate it (UI or server), Then it is refused.
- AC5 Given any action that would leave no active Admin, When attempted, Then it is refused with a message explaining why.

**FR-007: MUST — An Admin sets a user's password at creation and can reset another user's password.** (DEC-21, DEC-40) — Rules: BR-03, BR-05
- AC1 Given another user, When the Admin sets a new password, Then the old password stops working and the new one works.
- AC2 Given the Admin's own account, When they try to reset their own password (UI or server), Then it is refused.
- AC3 Given the sign-in page, When a user looks for "forgot password", email or SMS recovery, Then none exists.
- AC4 Given any user, When they look for a way to change their own password, Then none exists in v1 (FE-13).

**FR-008: MUST — There is no self-registration.** (DEC-01) — Rules: BR-04
- AC1 Given the sign-in page, When a visitor looks for a way to create an account, Then none exists.

**FR-009: MUST — User accounts are never deleted, only deactivated.** (DEC-22) — Rules: BR-04
- AC1 Given user management (UI or server), When an Admin tries to delete a user, Then no such action exists.

### F-02 — Asset management

**FR-010: MUST — An Admin can register an asset.** (brief §Asset Mgmt, DEC-03, DEC-06) — Rules: BR-06, BR-08, BR-10, BR-11, BR-13, BR-17, BR-19
- AC1 Given name, category, status and location, When the Admin saves, Then the asset is created and appears in list, map and dashboard counts.
- AC2 Given any required field empty, or a name of only spaces, When the Admin saves, Then nothing is saved and each problem field is indicated.
- AC3 Given a name of 100 characters and notes of 1,000 characters, When saved, Then they are accepted; given 101 or 1,001, Then they are refused with the limit shown.
- AC4 Given no image and no notes, When the Admin saves, Then the asset is created normally.
- AC5 Given the form, When shown, Then there is no input for asset number or registration date.
- AC6 Given an asset name already used by another asset, When the Admin saves, Then it is accepted.

**FR-011: MUST — An Admin can edit an asset's name, category, status, location, notes and image.** (brief §Asset Mgmt, DEC-11) — Rules: BR-06, BR-07, BR-08, BR-09, BR-11, BR-13, BR-19
- AC1 Given an asset, When the Admin changes editable fields and saves, Then the new values show in list, map, details and dashboard.
- AC2 Given an asset, When edited, Then its number and registration date cannot be changed (UI or server).
- AC3 Given values breaking BR-08 or BR-11, When the Admin saves, Then the change is refused and the previous values remain.
- AC4 Given a status change, When saved, Then only the new status is kept (no history).
- Concurrent edits by two Admins: NFR-012 (DEC-48).

**FR-012: MUST — An Admin can delete (archive) an asset.** (brief §Asset Mgmt, DEC-12) — Rules: BR-06, BR-12
- AC1 Given an asset, When the Admin chooses delete, Then they must confirm; cancelling leaves the asset unchanged.
- AC2 Given a confirmed deletion, When list, map, search, filters and dashboard are viewed, Then the asset no longer appears and counts decrease.
- AC3 Given an archived asset, When new assets are created, Then its number is never reused.
- AC4 Given any user, When looking for archived assets (UI or direct address), Then they are not available (FE-09).

**FR-013: MUST — Any signed-in user can view an asset's full details.** (brief §Users, §Map) — Rules: BR-01, BR-12
- AC1 Given an active asset, When a user opens it from the list or the map, Then all 8 fields are shown (image if present).
- AC2 Given an asset without image or notes, When opened, Then those fields are shown as empty, not as errors.

**FR-014: MUST — Asset status is one of exactly three values.** (brief §Asset Mgmt, DEC-11) — Rules: BR-09
- AC1 Given the asset form, When the Admin picks a status, Then only the three values are offered.
- AC2 Given any other value sent to the server, When saved, Then it is rejected.

**FR-015: MUST — An asset can have one optional image.** (DEC-06) — Rules: BR-10
- AC1 Given a JPG or PNG ≤ 5 MB, When attached, Then it is saved and shown in the asset details.
- AC2 Given another file type (including a file renamed to .jpg that is not an image), When attached, Then it is refused with a message naming the allowed types.
- AC3 Given an image > 5 MB, When attached, Then it is refused with a message stating the 5 MB limit.
- AC4 Given an asset with an image, When the Admin edits it, Then they can replace or remove the image; if a replacement is refused, the previous image remains.

**FR-016: MUST — There is an asset list screen.** (DEC-14) — Rules: BR-12
- AC1 Given active assets, When a user opens the list, Then each row shows at least number, name, category, status and registration date.
- AC2 Given 10,000 assets, When the list is opened, Then it stays usable (paged or progressively loaded) within NFR-002.
- AC3 Given a row, When the user selects it, Then the asset details open and the asset can be located on the map.
- AC4 Given no active assets, When the list opens, Then an empty-state message is shown instead of an empty table.

**FR-017: MUST — The asset number is generated by the system, unique and permanent.** (DEC-04) — Rules: BR-06
- AC1 Given a new asset, When saved, Then it receives a number no other asset (active or archived) has or had.
- AC2 Given an existing asset, When anyone tries to change its number (UI or server), Then it is not possible.

**FR-018: MUST — The registration date is set automatically at creation and never changes.** (DEC-07) — Rules: BR-07
- AC1 Given a new asset, When saved, Then its registration date is the creation date in Asia/Riyadh time (including saves just after midnight Riyadh time).
- AC2 Given an existing asset, When edited, Then the registration date is unchanged.

### F-03 — Category management

**FR-020: MUST — An Admin can add a category with an Arabic and an English name.** (brief §Categories, DEC-05, DEC-41) — Rules: BR-14, BR-19
- AC1 Given two unused names, When the Admin saves, Then the category is available in the asset form, filters and dashboard.
- AC2 Given a missing Arabic or English name, When saved, Then it is refused.
- AC3 Given an Arabic name identical to an existing category's Arabic name, When saved, Then it is refused.
- AC4 Given an English name equal to an existing one ignoring letter case (`Trees` vs `trees`), When saved, Then it is refused.
- AC5 Given an Arabic name that differs from an existing one only in letter form (أ vs ا), When saved, Then it is accepted.
- AC6 Given an Arabic or English name of 50 characters, When saved, Then it is accepted; given 51 characters or only spaces, Then it is refused with the rule shown.

**FR-021: MUST — Every asset belongs to exactly one category.** (brief §Asset Mgmt, DEC-06) — Rules: BR-08
- AC1 Given the asset form, When no category is chosen, Then the asset cannot be saved.

**FR-022: MUST — An Admin can rename a category; uniqueness is re-checked and its assets stay linked.** (DEC-13, DEC-24, DEC-41) — Rules: BR-14, BR-19
- AC1 Given a category with assets, When renamed, Then all its assets show the new name in the user's language.
- AC2 Given a new name used by **another** category, When saved, Then the rename is refused.
- AC3 Given a change of letter case only in the category's own English name (`trees` → `Trees`), When saved, Then it is accepted.
- AC4 Given a new name of 51 characters or only spaces, When saved, Then the rename is refused.

**FR-023: MUST — A category linked to any asset cannot be deleted.** (DEC-13, DEC-29) — Rules: BR-15
- AC1 Given a category with at least one active or archived asset, When the Admin deletes it, Then deletion is refused with a message explaining why.
- AC2 Given a category with no assets at all, When the Admin deletes it and confirms, Then it is removed.
- Note: a category that ever had an asset stays permanently; deactivation is FE-15.

**FR-024: MUST — The system starts with demo categories: light poles, trees, guide signs.** (DEC-13, DEC-16) — Rules: BR-14
- AC1 Given a fresh installation with demo data, When an Admin opens categories, Then these three exist in AR and EN and can be edited like any other.

### F-04 — Interactive map

**FR-030: MUST — The Admin sets an asset's location by picking one point on the map.** (brief §Map, DEC-09) — Rules: BR-11
- AC1 Given the asset form, When the Admin picks a point on the map, Then that point is stored as the asset location.
- AC2 Given an existing asset, When the Admin moves its point and saves, Then the new location is stored.
- AC3 Given the form, When no point is picked, Then the asset cannot be saved.

**FR-031: MUST — The map shows all active assets.** (brief §Map) — Rules: BR-12
- AC1 Given active assets, When a user opens the map, Then each is shown at its location; archived assets are not shown.
- AC2 Given 10,000 assets, When the map opens, Then it loads within NFR-002 and stays usable while panning and zooming.
- AC3 Given no active assets, When the map opens, Then it shows Saudi Arabia with an empty-state message.

**FR-032: MUST — Assets are visually distinguished by status.** (brief §Map, DEC-38) — Rules: BR-09
- AC1 Given assets with different statuses, When shown, Then each status has a distinct symbol and a legend explains it.
- AC2 Given a user who cannot distinguish colors, When viewing the map, Then status is still distinguishable (shape or label, not color alone).

**FR-033: MUST — Selecting an asset on the map shows its data.** (brief §Map) — Rules: BR-01
- AC1 Given the map, When a user selects an asset, Then number, name, category, status and image (if any) are shown with a link to full details.
- AC2 Given an Admin, Then edit and delete actions are available there; for a Viewer they are not.

**FR-034: MUST — Search by part of the asset number or name, and filter by category, status and registration-date range; results apply to both list and map.** (brief §Map, DEC-14) — Rules: BR-07, BR-12, BR-16
- AC1 Given part of a number or name, When searched, Then list and map show only matching active assets.
- AC2 Given English text in any letter case, When searched, Then matching is case-insensitive.
- AC3 Given Arabic text using أ/إ/آ/ا, ة/ه or ى/ي differently from the stored name («انارة» vs «إنارة»), When searched, Then the asset is found.
- AC4 Given text with or without diacritics («مُضيء» vs «مضيء»), When searched, Then the asset is found either way.
- AC5 Given one or more filters (category, status, date from–to inclusive), When applied, Then list and map show only assets matching all of them; stored and displayed names are unchanged.
- AC6 Given a "from" date later than the "to" date, When applied, Then the filter is not applied and the user is told why.
- AC7 Given empty search text, When submitted, Then all active assets (with any active filters) are shown.
- AC8 Given no match, When searching, Then a clear "no results" message is shown.

**FR-035: MUST — Nearby-asset warning.** (brief §Map, DEC-10, DEC-23) — Rules: BR-12, BR-13
- AC1 Given one or more active assets of the same category ≤ 10 m from the point, When the Admin is about to save a new asset, Then a warning lists all of them with number, name and distance.
- AC2 Given an existing asset whose location or category is changed, When saving, Then the same check runs, excluding the asset itself.
- AC3 Given the warning, When the Admin confirms, Then the asset is saved without asking for a reason; When they cancel, Then nothing is saved and the form keeps their input.
- AC4 Given only assets of other categories, archived assets, or assets > 10 m away, When saving, Then no warning appears.
- AC5 Given an edit that changes neither location nor category, When saving, Then no check runs.

**FR-036: MUST — A location outside KSA is rejected with the reason shown.** (DEC-09) — Rules: BR-11
- AC1 Given a point outside the Kingdom's borders (create or edit), When the Admin saves, Then the asset is not saved and the message says the location must be inside Saudi Arabia.
- AC2 Given a point inside the borders, When saved, Then it is accepted.
- AC3 Given a request sent directly to the server with an outside point, When processed, Then it is rejected.
- Border definition (land / territorial waters, dataset) = engineering decision (ADR).

**FR-037: COULD — "My location" button moves the map to the user's position.** (DEC-26) — Optional; may be deferred without affecting core completion or design approval.
- AC1 Given a device that allows location, When the user taps "my location", Then the map centres on their position.
- AC2 Given the map centred there, When the user picks or adjusts the point, Then the picked point (not the device position) is saved.
- AC3 Given location permission refused or unavailable, When registering, Then registration works normally by picking on the map.

### F-05 — Dashboard

**FR-040: MUST — The dashboard shows the total number of active assets.** (brief §Dashboard, DEC-02) — Rules: BR-01, BR-12
- AC1 Given N active and M archived assets, When the dashboard opens, Then the total shows N.
- AC2 Given no active assets, When the dashboard opens, Then all counts show 0 (not errors).

**FR-041: MUST — The dashboard shows the number of active assets per category.** (brief §Dashboard) — Rules: BR-12
- AC1 Given assets in several categories, When the dashboard opens, Then each category shows its count, in the user's language, and the counts sum to the total.
- AC2 Given a category with no active assets, When shown, Then it appears with 0.

**FR-042: MUST — The dashboard shows the number of active assets per status.** (brief §Dashboard) — Rules: BR-09, BR-12
- AC1 Given assets in the 3 statuses, When the dashboard opens, Then each status shows its count and the counts sum to the total.
- AC2 Given an asset changes status or is archived, When the dashboard is reopened, Then the counts reflect it.

**FR-043: Dropped** — Dashboard drill-down. Reason: DEC-27 → FE-14.

### F-06 — Bilingual interface

**FR-050: MUST — The interface works in Arabic (default) and English.** (brief §General, DEC-17) — Rules: BR-17, BR-18
- AC1 Given a first visit, When the system opens, Then it is in Arabic, right-to-left.
- AC2 Given the language switch, When the user picks English, Then labels, messages, legend and category names change and the layout becomes left-to-right.
- AC3 Given the user returns on the same device, When they open the system, Then their last language is used.
- AC4 Given asset names and notes, When the language is switched, Then they are shown as entered (not translated).

**FR-051: MUST — Dates are Gregorian, DD/MM/YYYY, Asia/Riyadh.** (DEC-08) — Rules: BR-07
- AC1 Given any date on any screen, in either language, When shown, Then it follows DD/MM/YYYY.

### F-07 — Responsive web

**FR-060: MUST — The system works in desktop and mobile browsers, with an internet connection.** (brief §General, DEC-18, DEC-35) — Rules: —
- AC1 Given a phone browser (≈ 360–430 px wide), When any screen is opened, Then it is usable without horizontal scrolling.
- AC2 Given a desktop browser, When any screen is opened, Then the extra space is used (e.g. map and panel side by side).
- AC3 Given no connection, When the user acts, Then a clear message says a connection is required and no data is lost from an open form.

---

## 7. Non-functional requirements

| ID | Requirement | Class | Source | Verified by |
|---|---|---|---|---|
| NFR-001 | Supports the initial volume: 50 user accounts and 10,000 assets (not a maximum). No requirement for all users to be online at once. | Core | brief, DEC-36, DEC-37, DEC-42 | Test with seeded data at the initial volume |
| NFR-002 | Page load **≤ 3 s** under the approved test conditions | Core | DEC-32, DEC-34, DEC-42 | Conditions defined in Phase 03 (ADR); measured in QA at the initial volume |
| NFR-003 | Every protected request is authenticated and authorized on the server (BR-02) | Core | brief, DEC-22 | Permission tests per action, role, deactivation, role change |
| NFR-004 | Data protection: passwords never stored or shown readable; data protected in transit; policy per Technical Spec | Core | brief, DEC-21 | Security review in QA |
| NFR-005 | Simple UX: main tasks in few steps; AR/EN; RTL/LTR | Core | brief | Design walkthrough (Phase 02) |
| NFR-006 | Map opens on Saudi Arabia and covers it well | Core | brief, DEC-19 | Visual check; ADR on map provider |
| NFR-007 | Supported browsers: latest stable **Chrome, Edge, Safari, Firefox** (desktop and their mobile versions) | Core | DEC-35 | QA run on each |
| NFR-008 | Technical, security and operational logs (no business audit screen) | Core | DEC-15 | Logging design in Technical Spec |
| NFR-009 | Demo data for development, testing and demo | Core | DEC-16 | Seed with realistic KSA sample assets |
| NFR-010 | No paid map/GIS service without real need; any cost needs prior BO approval | Core | DEC-19 | ADR lists cost and licence |
| NFR-011 | Runnable and testable deliverable; no production-hosting constraints | Core | DEC-19 | Run guide (Phase 06) |
| NFR-012 | No user's change is lost silently when two users edit the same record (asset, category, user): a save based on data that changed since it was opened is refused with a clear message, the user's input is kept, the latest data can be reviewed and the edit retried; the check and the update are one atomic step | **Core** | DEC-28, DEC-48 | Concurrency tests (NFR-012 AC1–AC4 below) |
| NFR-013 | Accessibility basics: keyboard use, visible focus, color contrast, field labels, clear error messages, status not by color alone. No formal certificate. | Core | DEC-38 | Design checklist (Phase 02) + QA checks |
| NFR-014 | Search and filter results **≤ 2 s** under the approved test conditions | Core | DEC-33, DEC-34 | Measured in QA at the initial volume |
| NFR-015 | Scalability: the core architecture handles 250 accounts and 50,000 assets without redesign (not 250 concurrent users). NFR-002 / NFR-014 are mandatory at the initial volume; at this larger volume performance is measured and documented. No extra complexity only for scalability. | Core | DEC-42 | Phase 03 ADR shows no redesign is needed; QA measures and documents at 250 / 50,000 |

---

**NFR-012 acceptance criteria (DEC-48)**
- AC1 Given two users opened the same asset, category or user record, When the first saves and the second then saves, Then the second save is refused with a message that the record was changed by another user, and the first save is kept.
- AC2 Given that refusal, Then the second user's input stays in the form and the latest saved values can be viewed, and the edit can be retried.
- AC3 Given an asset archived by one Admin while another edits it, When the second saves, Then the save is refused the same way.
- AC4 Given two saves arriving at the same moment, When processed, Then exactly one succeeds (atomic check and update).
- Safari (NFR-007, DEC-51): a real Safari run needs a Mac or iPhone; if none is available, WebKit is used and the test report states that real Safari was **not** tested — WebKit passing is not counted as Safari passing.

## 8. Business-rule coverage (every BR is tested by at least one AC)

| BR | Covered by AC |
|---|---|
| BR-01 | FR-002 AC1 · FR-003 AC1–AC4 · FR-033 AC2 |
| BR-02 | FR-003 AC3–AC4 · FR-005 AC2 · FR-006 AC2 |
| BR-03 | FR-005 AC4 · FR-006 AC4–AC5 · FR-007 AC2 |
| BR-04 | FR-006 AC1–AC3 · FR-008 AC1 · FR-009 AC1 |
| BR-05 | FR-001 AC2–AC3 · FR-004 AC2, AC5–AC6 · FR-005 AC3 · FR-007 AC1 |
| BR-06 | FR-010 AC5 · FR-011 AC2 · FR-012 AC3 · FR-017 AC1–AC2 |
| BR-07 | FR-018 AC1–AC2 · FR-034 AC5 · FR-051 AC1 |
| BR-08 | FR-010 AC2–AC3 · FR-011 AC3 · FR-021 AC1 |
| BR-09 | FR-014 AC1–AC2 · FR-032 AC1 · FR-042 AC1–AC2 |
| BR-10 | FR-015 AC1–AC4 |
| BR-11 | FR-030 AC1–AC3 · FR-036 AC1–AC3 |
| BR-12 | FR-012 AC2–AC4 · FR-031 AC1 · FR-034 AC1 · FR-035 AC4 · FR-040 AC1 |
| BR-13 | FR-035 AC1–AC5 |
| BR-14 | FR-020 AC2–AC6 · FR-022 AC2–AC4 |
| BR-15 | FR-023 AC1–AC2 |
| BR-16 | FR-034 AC1–AC4 |
| BR-17 | FR-010 AC6 · FR-050 AC4 · trimming: covered by the field tests of FR-004, FR-010, FR-020 (TC in Phase 05) |
| BR-18 | FR-050 AC1, AC3 |
| BR-19 | FR-004 AC3 · FR-005 AC5 · FR-010 AC2 · FR-020 AC6 · FR-022 AC4 |

## 9. Coverage (brief → requirement)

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
| 50 users, 10,000 assets | NFR-001, NFR-002, NFR-014, NFR-015 |
| Simple, easy UX | NFR-005, NFR-013 |
| Data protection & permissions | FR-001…FR-009, NFR-003, NFR-004, NFR-008, NFR-012 |

---

## 10. Open items

None. Q-30 → DEC-41, Q-31 → DEC-42.

## 11. Change log

| Version | Date | Change | Source |
|---|---|---|---|
| 1.0-RC1 | 2026-12-13 | First consolidated spec | DEC-01…19 |
| 1.0 | 2026-12-13 | Round-2 decisions, scope classes, C-1/C-2 raised | DEC-20…29 |
| 1.1 | 2026-12-13 | Business Rules BR-01…18 with feature/FR mapping and AC coverage; field limits; NFR-002 refined (≤ 3 s), NFR-013 accessibility, NFR-014 search ≤ 2 s, NFR-007 browsers, NFR-001 volume wording; C-1/C-2 confirmed (FR-007 AC2, FR-034 AC4); edge-case AC (empty states, date range, file disguised as image, cancel on warning, own-case rename); AC count no longer fixed | Review-1, DEC-30…40 |
| 1.3 | 2026-12-14 | BO decisions at G3 review 1: NFR-012 Core with AC1–AC4 (DEC-48); BR-17 trimming of names (DEC-49); BR-10 image metadata removed (DEC-50); Safari test rule (DEC-51) | `bo-answers/2026-12-14-g3-review-1.md` |
| 1.2 | 2026-12-13 | Field limits for username / full name / category names; BR-19 blank values in all mandatory fields; FR-004 AC3, AC5, AC6; FR-005 AC5; FR-020 AC6; FR-022 AC4; NFR-001 wording; NFR-015 scalability; no open items | Review-2, DEC-41, DEC-42 |

## 12. Approval

| Version | Date | By | Result |
|---|---|---|---|
| 1.0 | 2026-12-13 | Business Owner | Reviewed — changes requested (Review-1) |
| 1.1 | 2026-12-13 | Business Owner | Reviewed — Q-30, Q-31 decided; minor updates requested (Review-2) |
| 1.2 | 2026-12-13 | Business Owner | **Approved — Gate G1** (`bo-answers/2026-12-13-g1-approval.md`) |
| 1.3 | 2026-12-14 | Business Owner | Changes are the BO's own decisions DEC-48…51 (`bo-answers/2026-12-14-g3-review-1.md`); no other content changed |
