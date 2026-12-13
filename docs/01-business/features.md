# GeoAssets — Features & Requirements

> **SUPERSEDED** by `approved-business-spec.md` (v1.0-RC1, 2026-12-13). Kept as the v0.1 draft for history. FR IDs are unchanged; new FRs were added there (FR-005…FR-008, FR-017, FR-018, FR-022…FR-024, FR-036, FR-043, FR-051).

| | |
|---|---|
| Version | 0.1 (draft — items marked OPEN wait for BO answers) |
| Date | 2026-12-13 |
| Skill | `business-analyst` |

Format: `FR-xxx: <PRIORITY> — <capability>` · Priority = MoSCoW · Acceptance criteria (AC) in Given/When/Then → become test cases in Phase 05.
**OPEN (Q-xx)** = the exact value/rule depends on the Business Owner's answer. IDs are never renumbered.

---

## Feature list

| ID | Feature | Brief section | FRs |
|---|---|---|---|
| F-01 | Sign-in & role-based access | Users, General (data protection) | FR-001 … FR-004 |
| F-02 | Asset management | Asset Management | FR-010 … FR-016 |
| F-03 | Category management | Asset Categories | FR-020 … FR-021 |
| F-04 | Interactive map | Interactive Map | FR-030 … FR-035 |
| F-05 | Dashboard | Dashboard | FR-040 … FR-042 |
| F-06 | Bilingual interface (AR/EN) | General | FR-050 |
| F-07 | Responsive web (desktop + mobile) | General | FR-060 |

---

## F-01 — Sign-in & role-based access

**FR-001: MUST — Only signed-in users can access the system.**
- AC1 Given a visitor who is not signed in, When they open any page, Then they are sent to the sign-in page.
- AC2 Given valid credentials, When the user signs in, Then they reach the home screen of their role.
- AC3 Given invalid credentials, When the user signs in, Then access is refused with a message that does not reveal which part was wrong.
- AC4 Given a signed-in user, When they sign out, Then protected pages are no longer accessible.
- Sign-in method: **OPEN (Q-01)**

**FR-002: MUST — A System Admin can use every function of the system.**
- AC1 Given an Admin, When they open assets, categories, map and dashboard, Then all are available including add/edit/delete actions.
- AC2 Given an Admin, When they perform any management action, Then it succeeds if the data is valid.

**FR-003: MUST — A Viewer can view, search and browse on the map, but cannot change anything.**
- AC1 Given a Viewer, When they open the asset list or map, Then they see assets and can search/filter.
- AC2 Given a Viewer, When they look at any screen, Then no add/edit/delete controls are shown.
- AC3 Given a Viewer, When they send a change request directly to the server (bypassing the UI), Then it is rejected.
- AC4 Dashboard access for Viewer: **OPEN (Q-02)**

**FR-004: MUST — User accounts can be created and assigned a role.**
- Who creates accounts and how: **OPEN (Q-01)** — AC written after the answer.

---

## F-02 — Asset management

**FR-010: MUST — An Admin can register a new asset with: number, name, category, status, location, image, notes; the registration date is recorded.**
- AC1 Given an Admin on the new-asset form, When they fill all required fields and save, Then the asset is created and appears in the list and on the map.
- AC2 Given a required field is missing, When the Admin saves, Then the asset is not saved and the missing field is indicated.
- AC3 Given a saved asset, When it is opened, Then its registration date is shown.
- Required fields **OPEN (Q-06)** · asset number rules **OPEN (Q-04)** · data language **OPEN (Q-05)** · registration date rule **OPEN (Q-07)**

**FR-011: MUST — An Admin can edit an existing asset.**
- AC1 Given an existing asset, When the Admin changes fields and saves, Then the new values are shown everywhere (list, map, details, dashboard).
- AC2 Given invalid data, When the Admin saves, Then the change is refused and the previous values remain.
- AC3 Given the Admin changes the status, When saved, Then the map symbol and dashboard counts reflect the new status.
- Status history **OPEN (Q-11)** · change log **OPEN (Q-15)**

**FR-012: MUST — An Admin can delete an asset.**
- AC1 Given an asset, When the Admin chooses delete, Then they must confirm before deletion happens.
- AC2 Given a confirmed deletion, When the list, map and dashboard are viewed, Then the asset no longer appears and counts decrease.
- Permanent vs archive **OPEN (Q-12)**

**FR-013: MUST — Any signed-in user can view an asset's full details.**
- AC1 Given an asset, When a user opens it (from list or map), Then all its fields and its image are shown.
- AC2 Given an asset without optional data, When opened, Then empty fields are shown clearly as empty (not as errors).

**FR-014: MUST — Asset status is one of exactly three values: Good, Needs Maintenance, Out of Service.**
- AC1 Given the asset form, When the Admin chooses a status, Then only these three values are offered.
- AC2 Given any other value sent to the server, When saved, Then it is rejected.

**FR-015: MUST — An asset can have an image.**
- AC1 Given the asset form, When the Admin attaches an image from the device (or camera on mobile), Then it is saved with the asset and shown in its details.
- AC2 Given a file that is not an allowed image, When attached, Then it is refused with a clear message.
- Count, max size, formats, required? **OPEN (Q-06)**

**FR-016: MUST — The asset list can be browsed (table / list view).**
- AC1 Given assets exist, When a user opens the asset list, Then assets are listed with number, name, category, status.
- AC2 Given 10,000 assets, When the list is opened, Then it remains usable (paged or progressively loaded).
- Note: the brief does not name a list screen explicitly; it is implied by "view assets and search" (§Users). Confirm in **Q-14**.

---

## F-03 — Category management

**FR-020: MUST — An Admin can add, rename and delete asset categories.**
- AC1 Given an Admin, When they add a category with a name, Then it becomes available in the asset form and filters.
- AC2 Given a duplicate category name, When saved, Then it is refused.
- AC3 Given a renamed category, When assets are viewed, Then they show the new name.
- AC4 Deleting a category that has assets: **OPEN (Q-13)**
- Initial list (poles, trees, signs …): **OPEN (Q-13)**

**FR-021: MUST — Every asset belongs to exactly one category.**
- AC1 Given the asset form, When no category is chosen, Then the asset cannot be saved.

---

## F-04 — Interactive map

**FR-030: MUST — The Admin sets the asset location on the map when registering or editing.**
- AC1 Given the asset form, When the Admin places a point on the map, Then its coordinates are stored with the asset.
- AC2 Given an existing asset, When the Admin moves its point and saves, Then the new location is stored.
- Capture methods (map click / device GPS / typed coordinates), geometry type, KSA bounds: **OPEN (Q-09)**

**FR-031: MUST — The map shows all assets.**
- AC1 Given assets exist, When a user opens the map, Then every (non-deleted) asset is shown at its location.
- AC2 Given 10,000 assets, When the user pans and zooms, Then the map stays responsive (target in NFR-002).

**FR-032: MUST — Assets are visually distinguished by status.**
- AC1 Given assets with different statuses, When shown on the map, Then each status has a distinct symbol and a legend explains it.
- AC2 Given a user with color-vision deficiency, When viewing the map, Then status is still distinguishable (not by color alone).

**FR-033: MUST — Selecting an asset on the map shows its data.**
- AC1 Given the map, When the user selects an asset, Then its key data (number, name, category, status, image) is shown with a link to full details.
- AC2 Given an Admin, When the asset data is shown, Then edit/delete actions are available; for a Viewer they are not.

**FR-034: MUST — Users can search and filter assets (on the map and list).**
- AC1 Given a search text, When the user searches, Then matching assets are shown and the map focuses on them.
- AC2 Given a filter (e.g. category, status), When applied, Then only matching assets are shown on map and list.
- AC3 Given no match, When searching, Then a clear "no results" message is shown.
- Searchable fields and filters: **OPEN (Q-14)**

**FR-035: MUST — When registering an asset, nearby existing assets are detected to avoid duplicates.**
- AC1 Given an existing asset near the chosen location, When the Admin places the new point, Then the nearby asset(s) are highlighted with their details.
- AC2 Given no asset nearby, When the Admin saves, Then no duplicate warning appears.
- Distance, same-category only, warn vs block: **OPEN (Q-10)**

---

## F-05 — Dashboard

**FR-040: MUST — Dashboard shows the total number of assets.**
- AC1 Given N (non-deleted) assets, When the dashboard opens, Then the total shows N.

**FR-041: MUST — Dashboard shows the number of assets per category.**
- AC1 Given assets in several categories, When the dashboard opens, Then each category shows its count and the counts sum to the total.
- AC2 Given a category with zero assets, When shown, Then it appears with 0.

**FR-042: MUST — Dashboard shows the number of assets per status.**
- AC1 Given assets in different statuses, When the dashboard opens, Then each of the 3 statuses shows its count and they sum to the total.
- AC2 Given an asset changes status, When the dashboard is reopened, Then counts reflect the change.
- Viewer access: **OPEN (Q-02)**

---

## F-06 — Bilingual interface

**FR-050: MUST — The whole interface is available in Arabic and English.**
- AC1 Given the interface, When the user switches language, Then all labels, messages and the map legend change language.
- AC2 Given Arabic, When displayed, Then the layout is right-to-left; English is left-to-right.
- AC3 Given the user returns later, When they open the system, Then their last chosen language is used.
- Default language **OPEN (Q-17)** · language of entered data **OPEN (Q-05)** · calendar **OPEN (Q-08)**

---

## F-07 — Responsive web

**FR-060: MUST — The system works in desktop and mobile browsers.**
- AC1 Given a mobile phone browser, When any screen is opened, Then it is usable without horizontal scrolling.
- AC2 Given a desktop browser, When any screen is opened, Then it uses the larger space (e.g. map + panel side by side).
- Offline use in the field: **OPEN (Q-18)**

---

## Non-functional requirements

| ID | Requirement | Source | Measure |
|---|---|---|---|
| NFR-001 | Supports at least 50 users and 10,000 assets | General | Seeded test with 10,000 assets and 50 accounts |
| NFR-002 | Map and list stay responsive with 10,000 assets | General ("simple and easy") | Numeric target set in Tech Spec (technical, ADR) |
| NFR-003 | All access is authenticated; permissions enforced on the server | General (data protection, permissions) | Permission test cases for every endpoint |
| NFR-004 | Personal/asset data protected in transit and at rest per applicable KSA rules | General (data protection) | Hosting / residency constraints **OPEN (Q-19)** |
| NFR-005 | Simple UX: main tasks reachable in few steps, AR/EN, RTL/LTR | General | Design review + task walkthrough in Phase 02 |
| NFR-006 | Usage inside KSA: map opens on KSA | General | Initial map extent = KSA; location limits **OPEN (Q-09)** |
| NFR-007 | Runs in current desktop and mobile browsers | General | Browser list fixed in Tech Spec |

---

## Coverage table (brief → requirement)

| Brief bullet | Covered by |
|---|---|
| Simple system to inventory assets, location, follow condition | F-02, F-04, FR-011 (Q-11) |
| Admin: manage assets & categories, view all data & indicators | FR-002, F-02, F-03, F-05 |
| Viewer: view, search, map, no editing | FR-003, FR-013, FR-016, FR-034 |
| Asset fields (8) | FR-010, FR-013, FR-015 |
| 3 statuses | FR-014 |
| Admin add / edit / delete | FR-010, FR-011, FR-012 |
| Manage categories (poles, trees, signs) | FR-020, FR-021 |
| Map: set location on register | FR-030 |
| Map: show all assets | FR-031 |
| Map: distinguish by status | FR-032 |
| Map: show data on select | FR-033 |
| Map: search & filter | FR-034 |
| Map: detect nearby assets | FR-035 |
| Dashboard: total / by category / by status | FR-040, FR-041, FR-042 |
| Web application | F-07, NFR-007 |
| Arabic + English | FR-050 |
| Desktop + mobile browsers | FR-060 |
| Used inside KSA | NFR-006 |
| 50 users, 10,000 assets | NFR-001, NFR-002 |
| Simple, easy UX | NFR-005 |
| Data protection & permissions | FR-001, FR-003, NFR-003, NFR-004 |

All brief bullets are covered. No requirement exists that is not traceable to the brief.
