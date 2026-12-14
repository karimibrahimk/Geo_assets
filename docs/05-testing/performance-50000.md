# Performance report — 50,000 assets

| | |
|---|---|
| Date | 2026-12-14 |
| Data | `seed --assets 50000 --users 250`: 50000 active assets (+ archived), 250 accounts, 50000 counted on the map |
| Server | published build run from source on this machine; CPU 12th Gen Intel(R) Core(TM) i7-12650H × 16, RAM 15.7 GB |
| Client | Chromium (Playwright), new profile, empty cache, 1440 × 900 |
| Network | emulated 10 Mbit/s down, 2 Mbit/s up, 50 ms latency |
| Basemap | "No basemap": tiles from the external provider are excluded (tech spec §8) |
| Runs | 5, median reported |

| Measurement (ms) | Runs | Median | Limit |
|---|---|---|---|
| Page load: navigation → map has all points and the tiles show the counts (NFR-002, limit 3000) | 3908 / 3857 / 3834 / 3886 / 3862 | **3862** | reported |
| Search: input change → list count, map and tiles agree (NFR-014, limit 2000) | 1117 / 1134 / 1017 / 1103 / 1178 | **1117** | reported |
| Filter: status tile click → list count and map agree (NFR-014, limit 2000) | 289 / 291 / 201 / 293 / 185 | **289** | reported |
| List: first page of rows (FR-016 AC2) | 2591 / 2622 / 2568 / 2561 / 2562 | **2568** | reported |
| Server alone: GET /api/assets?q= (no network emulation) | 619 / 643 / 621 / 627 / 641 | **627** | reported |

At the larger volume (NFR-015) the numbers are measured and documented; they are not a pass / fail limit.
