# GeoAssets — User Flows

| | |
|---|---|
| Version | 0.1 (for review) |
| Date | 2026-12-13 |
| Input | `approved-business-spec.md` v1.2 (G1) |
| Skill | `product-designer` |

Each flow lists its steps, the screens used (`SCR-xx`, see `screens.md`) and the requirements / rules it exercises.
Error branches are shown with `↳`.

---

## Common

### UF-01 — Sign in and choose language (Admin, Viewer)
1. Open the system → **SCR-01 Sign-in** in Arabic, RTL (BR-18).
2. (Optional) switch to English → layout LTR; choice remembered on the device.
3. Enter username + password → **SCR-03 Assets (map view)**, the home screen.
   - ↳ wrong username or password → one generic message (FR-001 AC4).
   - ↳ deactivated account → refused (FR-006 AC1).
- FR-001, FR-008, FR-050 · BR-05, BR-18

### UF-02 — Session ends after deactivation or role change (any user)
1. User works normally.
2. An Admin deactivates them / changes their role.
3. Next action that calls the server → deactivated: **session-ended message** → SCR-01; role changed: the screen
   reloads with the new permissions (management controls appear / disappear).
- FR-005 AC2, FR-006 AC2 · BR-02

---

## Viewer and Admin — find and inspect

### UF-03 — Browse assets on the map
1. SCR-03 opens on Saudi Arabia with all active assets; dense areas are grouped and show a count.
2. Zoom in → individual assets, each with the status symbol; legend explains the 3 statuses.
3. Select an asset → **summary panel** (number, name, category, status, image) → "Details" → **SCR-05**.
- FR-031, FR-032, FR-033, FR-013 · BR-09, BR-12

### UF-04 — Search and filter (map and list share the same results)
1. On SCR-03 type part of a number or name (e.g. «انارة» finds «إنارة»; diacritics ignored).
2. Add filters: category, status, registration date from–to.
   - ↳ *Proposal CR-02 (needs BO approval):* pick several categories or statuses at once (any of them matches).
3. Map and list show the same result set; the result count is shown; "Clear" resets.
4. Switch to **list view** → same results as a table → select a row → SCR-05 or "Show on map".
   - ↳ no match → "No results" with a clear-filters action.
   - ↳ "from" date after "to" date → message next to the dates, filter not applied.
- FR-016, FR-034 · BR-07, BR-12, BR-16

### UF-05 — View the dashboard
1. Open **SCR-07 Dashboard** → total, count per category (in the user's language), count per status.
   - ↳ no assets → all counts 0 with an empty-state note.
- FR-040, FR-041, FR-042 · BR-09, BR-12

---

## Admin — manage

### UF-06 — Register an asset
1. SCR-03 → "Add asset" → **SCR-06 Asset form** (no number / date inputs: system-generated).
2. Fill name (≤ 100), category, status, notes (optional, ≤ 1,000), image (optional, JPG/PNG ≤ 5 MB).
3. Pick the location on the map inside the form (optional "My location" button centres the map — COULD).
4. Save →
   - ↳ missing / blank required field, or over a limit → message next to each field, nothing saved.
   - ↳ point outside Saudi Arabia → message "location must be inside Saudi Arabia", nothing saved.
   - ↳ active asset of the same category within 10 m → **nearby warning** listing number, name, distance →
     "Save anyway" (no reason) or "Back to form" (input kept).
5. Saved → success message with the new asset number → asset appears on map, list and dashboard.
- FR-010, FR-015, FR-017, FR-018, FR-021, FR-030, FR-035, FR-036, FR-037 · BR-06, BR-08, BR-10, BR-11, BR-13, BR-19

### UF-07 — Edit an asset
1. SCR-05 → "Edit" → SCR-06 pre-filled; number and registration date shown read-only.
2. Change fields; replace or remove the image; move the point.
3. Save → same validations as UF-06; the nearby check runs **only** if location or category changed, excluding the
   asset itself.
- FR-011, FR-015, FR-035 · BR-06…BR-09, BR-11, BR-13, BR-19

### UF-08 — Delete (archive) an asset
1. SCR-05 (or map summary) → "Delete" → **confirmation dialog** (explains the asset will disappear from all lists,
   map and counts).
2. Confirm → asset gone everywhere; Cancel → nothing changes.
- FR-012 · BR-06, BR-12

### UF-09 — Manage categories
1. **SCR-08 Categories** → list with Arabic name, English name, active-asset count.
2. Add / rename (Arabic + English, ≤ 50 each) →
   - ↳ duplicate name (Arabic exact; English ignoring case) or blank / too long → message next to the field.
3. Delete → if the category has any asset (active **or archived**) → refused with the reason; otherwise confirm.
- FR-020, FR-022, FR-023, FR-024 · BR-14, BR-15, BR-19

### UF-10 — Manage users
1. **SCR-09 Users** → list: username, full name, role, status.
2. Create → username (3–30, Latin letters / digits / `.` `_` `-`), full name (≤ 100), role, initial password.
   - ↳ username exists in any letter case, invalid characters, blank / too long → message next to the field.
3. Edit another user → full name and role (username read-only).
4. Reset another user's password.
5. Deactivate / reactivate another user.
   - ↳ own account: role change, deactivate and reset password are not offered (and refused by the server).
   - ↳ action would leave no active Admin → refused with the reason.
- FR-004…FR-007, FR-009 · BR-02…BR-05, BR-19

---

## Flow → requirement coverage
Every user-facing MUST FR appears in at least one flow; the full FR → screen mapping is in `screens.md` §3.
