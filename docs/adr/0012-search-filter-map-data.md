# 0012. Search, filter and map data: filtered in the API, clustered in the browser

Status: proposed (G3)      Date: 2026-12-13      Related: FR-016, FR-031, FR-034, BR-12, BR-16, NFR-002, NFR-014, NFR-015

## Context
One search + filter set drives list, map and KPI tiles together (FR-034, DD-01). Search tolerance rules (BR-16:
partial, case-insensitive English, Arabic letter variants, diacritics ignored) apply to matching only. Targets:
page ≤ 3 s, search / filter ≤ 2 s at 10,000 assets; measured and documented at 50,000 (NFR-015).

## Considered options
| Option | Pros | Cons | Cost | Effort |
|---|---|---|---|---|
| **A. API applies search + filters in SQL; returns (1) a page of list rows, (2) all matching points as compact arrays `[id, lng, lat, status]`, (3) counts per status; the map clusters in the browser (MapLibre GeoJSON source)** | One query path for list, map and tiles → always consistent; 10,000 points ≈ 0.3 MB JSON (gzip far less); clustering is built into MapLibre (prototype already uses it) | At 50,000 points the payload is ~5× — to be measured (NFR-015) | Free | Low |
| B. Server-side vector tiles (e.g. from SQLite / PostGIS) | Scales to millions | Tile server, cache invalidation on every edit; far beyond the need | Free / setup | High |
| C. Send all assets once, filter in the browser | Instant filtering | Full data to every client; search rules duplicated; worse at 50,000 | Free | Low |

Search normalisation: on every save the server stores `search_key` = name and number folded (lower-case, أ/إ/آ→ا,
ة→ه, ى→ي, diacritics and tatweel removed); a search term is folded the same way and matched with `LIKE %term%`.
Stored and displayed values stay unchanged (BR-16). Same fold function shared with the UI for the highlight only.

## Decision + why
**A.** Simplest design that keeps list, map and tiles consistent; fits the volumes; reuses the approved prototype's
clustering. Indexes: `(archived, category_id)`, `(archived, status)`, `(archived, registered_on)`, `search_key`.

## Consequences
- NFR-015 check in QA: same queries at 50,000 assets, timings recorded. If the map payload is too slow there,
  the contained change is to return clusters from the server for low zooms — no redesign.
- Archived assets are excluded in every query by a shared `active()` condition (BR-12), with an API test per endpoint.
