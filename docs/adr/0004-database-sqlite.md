# 0004. Database: SQLite (one file); spatial checks done in code

Status: **superseded by ADR-0017** (database: SQL Server, company standard) **and ADR-0018** (nearby check: the fixed ±0.0001° box below is wrong in the north — see ADR-0018)      Date: 2026-12-13      Related: NFR-001, NFR-011, NFR-014, NFR-015, FR-035, FR-036, BR-06, BR-12

## Context
Data: users, sessions, categories, assets (point location, status, dates, image reference). Volumes: 10,000 →
50,000 assets, 50 → 250 accounts, few concurrent writers (Admins). Spatial needs are small: "same-category active
assets within 10 m" (FR-035) and "point inside KSA" (FR-036). No hosting constraints; easy hand-over wanted.

## Considered options
| Option | Pros | Cons | Cost / licence | Effort |
|---|---|---|---|---|
| **A. SQLite file via `better-sqlite3` (WAL mode)** | Zero setup, one file to back up / hand over; transactions; fast for 50,000 rows; team used it in `mosque_manage` | One writer at a time (fine: few Admins); spatial math in code | Public domain / MIT | Lowest |
| A2. SQLite via Node's built-in `node:sqlite` | No native module | Still "Stability 1.2 – Release candidate" in the Node 24 and 26 docs (checked 2026-12-13) — revisit later | Free | Lowest |
| B. PostgreSQL + PostGIS | Real spatial SQL, multi-writer, standard for GIS | Separate server to install, run and hand over; more than the volumes need (NFR-015: "no extra complexity only for scalability") | Free (open source); hosting cost if hosted | Medium |
| C. SQL Server | Familiar in some teams | Licence for non-Express editions; heavy for this size | Express free (10 GB cap) | Medium |

Spatial in code (option A): nearby check = SQL bounding-box pre-filter on indexed `lat`/`lng` (± ~0.0001°), then
exact great-circle distance (haversine) ≤ 10 m in TypeScript; KSA check = point-in-polygon against the border
dataset (ADR-0006) loaded once at start-up.

## Decision + why
**A.** Meets volume and performance with nothing to install; the two spatial checks need no spatial database.
NFR-015: 50,000 rows is small for SQLite; the same schema works — measured in QA (ADR-0013).

## Consequences
- Good: `data/geoassets.db` + `data/images/` is the whole state; backup = copy the folder.
- Bad: if many simultaneous writers or advanced GIS queries are ever needed, move to PostgreSQL/PostGIS (the
  data-access layer is kept in one module to make that a contained change).
- Schema changes go through numbered migration files run at start-up.
