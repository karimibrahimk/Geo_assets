# GeoAssets — Business Analysis

> **v0.1 analysis, kept as history.** Its `Gap` / `OPEN` items were answered in round 1 — see `docs/decisions.md` (DEC-01…DEC-19) and the consolidated `approved-business-spec.md`.

| | |
|---|---|
| Version | 0.1 (draft — pending BO answers) |
| Date | 2026-12-13 |
| Source | `docs/00-brief/business-brief.md` |
| Skill | `business-analyst` |

Legend: **Fact** = stated in the brief · **Implies** = direct logical consequence, no new rule · **Gap** = not stated → `Q-xx` in `questions-for-bo.md`.

---

## 1. Section-by-section reading

### 1.1 Business Overview
| Type | Content |
|---|---|
| Fact | A public-utilities organization wants a **simple** system to inventory field assets, record their data and geographic location, and follow up their condition. |
| Implies | Core value = an accurate, de-duplicated inventory on a map. "Follow up condition" = the status field is maintained over time. |
| Gap | Does "follow up condition" need a history of status changes, or only the current status? → **Q-11** |

### 1.2 Users
| Type | Content |
|---|---|
| Fact | Two roles. **System Admin**: manage assets and categories, view all data and indicators. **Viewer**: view, search and browse assets on the map, no editing. |
| Implies | Every request must be authenticated and authorized by role. Viewer has no create/edit/delete anywhere. |
| Gap | Who creates user accounts and how users sign in → **Q-01**. Can the Viewer see the Dashboard ("indicators" are mentioned only for the Admin)? → **Q-02** |

### 1.3 Asset Management
| Type | Content |
|---|---|
| Fact | Asset fields: number, name, category, status, geographic location, image, notes, registration date. Statuses: Good / Needs Maintenance / Out of Service. Admin can add, edit, delete. |
| Implies | Status is a closed list of exactly 3 values. Each asset has one category (singular in brief). |
| Gap | Is the 8-field list final (e.g. city/district for filtering)? → **Q-03**. Asset number: who assigns it, format, uniqueness → **Q-04**. Data language (name/notes in AR, EN or both) → **Q-05**. Mandatory fields, image required?, image count/size → **Q-06**. Registration date: automatic or entered; calendar → **Q-07**, **Q-08**. Location = point only, how captured → **Q-09**. Delete = permanent or archive → **Q-12**. Record who changed what → **Q-15**. |

### 1.4 Asset Categories
| Type | Content |
|---|---|
| Fact | The system must support managing categories, e.g. street-light poles, trees, guide signs. |
| Implies | Admin can add / edit / delete categories. Categories appear as labels in the UI → shown in the user's language. |
| Gap | What happens to assets when their category is deleted; the initial category list → **Q-13** |

### 1.5 Interactive Map
| Type | Content |
|---|---|
| Fact | Map must allow: pick location when registering; show all assets; distinguish assets by status; show asset data when selected; search and filter; detect geographically close assets to avoid registering the same asset twice. |
| Implies | Map is both an input (location picker) and an output (browse). Status must be visually distinguishable (e.g. color + legend). |
| Gap | Search/filter fields → **Q-14**. Duplicate detection: distance, same category only?, warn or block → **Q-10**. Allowed map provider (paid vs free) and hosting constraints → **Q-19** |

### 1.6 Dashboard
| Type | Content |
|---|---|
| Fact | Simple dashboard: total assets, count by category, count by status. |
| Implies | Counts must match the asset list (deleted assets excluded — depends on Q-12). |
| Gap | Viewer access → **Q-02** |

### 1.7 General Requirements
| Type | Content |
|---|---|
| Fact | Web application · Arabic + English · desktop and mobile browsers · used inside KSA · initially 50 users and 10,000 assets · simple, easy UX · data protection and user permissions. |
| Implies | RTL (Arabic) and LTR (English) layouts. Responsive UI. Map initially focused on KSA. Must handle 10,000 assets on one map smoothly. |
| Gap | Default language → **Q-17**. Field use without internet → **Q-18**. Existing data to import / need to export → **Q-16**. Hosting / data residency and paid services → **Q-19**. Hijri vs Gregorian dates → **Q-08** |

---

## 2. Actors and permissions matrix

| Action | System Admin | Viewer | Source |
|---|---|---|---|
| Sign in | Yes | Yes | §Users + data protection |
| View asset list / details | Yes | Yes | §Users |
| Search and filter assets | Yes | Yes | §Users, §Map |
| Browse assets on map | Yes | Yes | §Users, §Map |
| Add asset | Yes | No | §Asset Management |
| Edit asset | Yes | No | §Asset Management |
| Delete asset | Yes | No | §Asset Management |
| Manage categories | Yes | No | §Users, §Categories |
| View dashboard | Yes | **OPEN (Q-02)** | §Users ("indicators" for Admin only) |
| Manage user accounts | **OPEN (Q-01)** | No | not stated |

---

## 3. Domain model (business level)

### 3.1 Asset
| Field (brief) | Meaning | Required? | Format / rule | Status |
|---|---|---|---|---|
| Asset number | Identifier of the asset | OPEN | OPEN — who assigns, format, unique | **Q-04, Q-06** |
| Asset name | Human-readable name | OPEN | Language OPEN | **Q-05, Q-06** |
| Category | One category from the managed list | Implied yes | Reference to Category | — |
| Status | Current condition | Implied yes | One of: Good, Needs Maintenance, Out of Service | — |
| Geographic location | Where the asset is | Implied yes | Geometry type + capture method OPEN | **Q-09** |
| Asset image | Photo of the asset | OPEN | Count, size, formats OPEN | **Q-06** |
| Notes | Free text | OPEN | Language OPEN | **Q-05, Q-06** |
| Registration date | When the asset was registered | Implied yes | Automatic or entered OPEN; calendar OPEN | **Q-07, Q-08** |

### 3.2 Asset Category
| Field | Meaning | Status |
|---|---|---|
| Name | Category label shown in UI | Language handling → **Q-05**; initial list → **Q-13** |

### 3.3 User
| Field | Status |
|---|---|
| Identity + role (Admin / Viewer) | Account creation and sign-in method → **Q-01** |

### 3.4 Asset status (closed list)
| Code | Arabic | English |
|---|---|---|
| GOOD | بحالة جيدة | Good condition |
| NEEDS_MAINTENANCE | يحتاج إلى صيانة | Needs maintenance |
| OUT_OF_SERVICE | خارج الخدمة | Out of service |

---

## 4. Glossary
| Term | Meaning in this project |
|---|---|
| Asset (أصل) | A physical field item owned by the organization, located at a point on the map |
| Category (تصنيف) | Type of asset (e.g. light pole, tree, sign) |
| Nearby assets (أصول متقاربة) | Assets within a distance threshold of a new location (threshold → Q-10) |
| BO | Business Owner — the manager, who answers business questions |

## 5. Out of scope (from manager guidance)
- Epics, governance, follow-up process.
- Anything not in the brief unless approved by a `DEC-xx`.
