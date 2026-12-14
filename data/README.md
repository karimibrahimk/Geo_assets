# data/

| File | What | Source / licence |
|---|---|---|
| `ksa-adm0.geojson` | Saudi Arabia ADM0 border, full resolution, used by the "inside KSA" check (ADR-0006, BR-11) | geoBoundaries gbOpen SAU-ADM0-44563762, build of 6 Nov 2026, source OpenStreetMap (boundary year 2017). **ODbL 1.0.** Attribution: "Boundary: geoBoundaries, © OpenStreetMap contributors (ODbL)". Downloaded 2026-12-14 from geoboundaries.org; SHA-256 `0ffb1fd510dde8866edfe0a15540c5a07be4acceda9171a792de4a86a605a370` |
| `images/` | Asset photos at run time (ADR-0009). Git-ignored | — |

**Border as published (ADR-0006 verification, `shared/ksa-points.json`):** the polygon follows the coastline and does
**not** include territorial waters. A coastal point on land (Jeddah corniche, Dammam corniche) and Farasan island are
inside; a point 200 m off the Jeddah shoreline is outside. To be stated in the run guide (T-35).
