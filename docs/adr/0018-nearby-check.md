# 0018. Nearby check: distance-based bounding box, then haversine (replaces the spatial part of ADR-0004)

Status: **accepted 2026-12-14 (G3, DEC-53)**. History: proposed (G3, review 2)      Date: 2026-12-14      Replaces: the fixed ±0.0001° box in ADR-0004 / ADR-0012
Related: FR-035, BR-12, BR-13, DEC-10, DEC-23, DEC-52 (6)

## Context
BR-13 / FR-035 define the warning:
- **When:** on create, on a location change, or on a category change.
- **Which assets:** active assets of the same category, **≤ 10 m** from the point, excluding the asset itself.
- **Effect:** a warning only.

**What was wrong in ADR-0004.** It used a fixed pre-filter box of ±0.0001°. One degree of longitude gets shorter as the latitude grows. At 31° N (northern KSA), 0.0001° of longitude is only about 9.5 m. So a same-category asset **9.9 m due east** falls outside the box and is never warned about. The G3 review found this (DEC-52 item 6).

## Considered options
| Option | Correct at every latitude | Cost | Effort |
|---|---|---|---|
| A. Fixed degree box (ADR-0004) | **No**: misses east/west neighbours in the north | 0 | — |
| **B. Box computed from the point's latitude and the distance, then exact haversine** | Yes, by construction (below) | 0 | S |
| C. SQL Server `geography` + `STDistance` | Yes | 0, but ties the schema to a spatial type (ADR-0017 keeps it portable) | M |

## Decision + why
**B.** It is exact, it uses the indexed `Lat` / `Lng` columns, and it needs no spatial type.

**Step 1: pre-filter box in SQL.**
1. Constants:
   - sphere radius R = 6,371,008.8 m, the same R the haversine uses;
   - metres per degree k = R·π/180 ≈ 111,195 m;
   - d = 10 m, with a margin m = 1 m.
2. Half-height of the box: dLat = (d + m) / k.
3. Half-width of the box: dLng = (d + m) / (k · cos(min(|φ| + dLat, 89.9°))).
   - φ is the latitude of the point.
   - The cosine is taken at the latitude farthest from the equator inside the box. That makes the box wide enough on both its north and south edges.
4. SQL filter:
   `WHERE Archived = 0 AND CategoryId = @c AND Id <> @self AND Lat BETWEEN φ±dLat AND Lng BETWEEN λ±dLng`
   - Index: `(Archived, CategoryId, Lat, Lng)`.
5. Why nothing is missed: on the sphere, a point within d has |Δφ| ≤ d/R and |Δλ| ≤ asin(sin(d/R) / cos φ). The box above contains that region. The 1 m margin covers rounding.

**Step 2: exact distance in C#.**
1. Compute the haversine distance from the point to each candidate in the box, with the same R.
2. Warn when the distance is **≤ 10.0 m**. "Within 10 m" includes 10 m exactly.
3. The warning list shows each asset's distance rounded to 0.1 m.

**Coordinate precision.**
- `Lat` / `Lng` are stored as `decimal(10,7)`. 7 decimals ≈ 1.1 cm.
- The server rounds a submitted point to 7 decimals **before** the check. So the check uses exactly the value that will be stored.

## Tests (DEC-52 item 6; part of T-19)
**Unit tests** on the pure function `Distance(a, b)` and `Box(φ, λ, d)`. Exact doubles, no database.
- Test points are made with the geodesic "destination point" formula on the same sphere:
  - **distances:** 9.9 m, 10.0 m, 10.1 m;
  - **directions:** N, NE, E, SE, S, SW, W, NW;
  - **latitudes:** 16.9° (Jazan), 24.7° (Riyadh), 31.3° (northern border).
- Expected results:
  - 9.9 and 10.0 → warn;
  - 10.1 → no warning;
  - every 9.9 m and 10.0 m point lies **inside** the box.
- **Regression for the old bug:** at 31.3° N, a point 9.9 m due east is inside the new box. It was outside the old ±0.0001° box.

**API tests** against LocalDB, with stored 7-decimal values:
- 9.9 m and 10.1 m in N / E / SW at the three latitudes. ±0.1 m is far larger than the 1.1 cm rounding, so storage cannot flip a result.
- Plus the BR-13 cases:
  - other category → no warning;
  - archived asset → no warning;
  - the asset itself is excluded;
  - an edit that changes neither location nor category → no check.

## Consequences
- **Good:** correct at every Saudi latitude; still one indexed query; no spatial type.
- **Bad:** none for the volumes. At most a handful of candidates per check.
