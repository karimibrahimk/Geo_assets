# 0006. Saudi border dataset and the "inside KSA" check

Status: **accepted 2026-12-14 (G3, DEC-53)**. History: proposed (G3) — revised 2026-12-14: server check now in C# (see "Check method")      Date: 2026-12-13      Related: FR-036, FR-030, BR-11, DEC-09, NFR-010

## Context
A location outside the Kingdom is rejected, in the UI and on the server (FR-036 AC1–AC3). The spec leaves the border
definition (land / territorial waters, dataset) to engineering. Assets are often on the coast (corniche light poles,
piers) and on islands (e.g. Farasan); a coarse coastline would wrongly reject them.
Licences checked on the dataset pages on 2026-12-13.

## Considered options
| Dataset | Licence / commercial use | Detail | Notes |
|---|---|---|---|
| **geoBoundaries gbOpen SAU ADM0** | ODbL 1.0 — allowed; attribution; share-alike applies to a derived boundary database we publish | Built from OpenStreetMap (boundary year 2017, updated Jan 2023); full + simplified GeoJSON | Detailed coastline and islands expected (OSM-based) — to be confirmed by test points |
| Natural Earth admin-0, 1:10m | Public domain — no conditions | Coarse (1:10 million scale); shows de facto control | Coastline simplification may put real coastal assets "outside"; small islands not confirmed |
| OpenStreetMap boundary relation (direct) | ODbL | Most detailed, current | Needs our own extraction step; Saudi–Yemen line follows the 2000 treaty in OSM |
| GADM | Non-commercial only without permission | Detailed | **Not usable** (licence) |
| HDX / OCHA (cod-ab-sau) | CC BY-IGO, but sourced from GADM | — | GADM restriction may carry over — not used |

Cost: every dataset above is free to download and use within its licence; the choice is about licence and detail, not money.

Check method (all options): point-in-polygon on the server with **NetTopologySuite** (BSD-3-Clause / EDL, checked
2026-12-14) and `NetTopologySuite.IO.GeoJSON4STJ` to read the file; the polygon is loaded once at start-up as a
*prepared geometry* (fast repeated checks). The UI runs the same check with `@turf/boolean-point-in-polygon` (MIT) for
an immediate message; the server check is the one that counts. Both run the same fixed test points (Consequences).

## Decision + why
**geoBoundaries gbOpen SAU ADM0 (full resolution)**, with the attribution "Boundary: geoBoundaries, © OpenStreetMap
contributors (ODbL)" in the About/legal note. Most detailed open dataset that allows this use; Natural Earth is the
fallback if a licence concern appears.
Rule: a point is inside if it lies inside the polygon **as published** (whether the published polygon includes
territorial waters is confirmed in the test below, then stated in the run guide).

## Consequences
- Verification task (before the FR-036 work is Done): fixed test points with expected results — inside: Riyadh,
  Jeddah corniche, Dammam corniche, Farasan island, a point 1 km inside the Yemen border; outside: Amman, Manama,
  Cairo, a point in the Red Sea mid-way to Sudan. If a coastal or island point fails, switch to the OSM relation and
  record a superseding ADR.
- Border segments in remote desert areas follow the dataset; this is an engineering approximation, not a legal
  statement (stated in the run guide).
- The file is ~a few MB; simplified for the browser (tolerance tested on the same points), full for the server.
