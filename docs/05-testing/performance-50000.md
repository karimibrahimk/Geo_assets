# Performance report — 50,000 assets

| | |
|---|---|
| Date | 2026-12-15 |
| Data | `seed --assets 50000 --users 250`: 50000 active assets (+ archived), 250 accounts, 50000 counted on the map |
| Server | published build run from source on this machine; CPU 12th Gen Intel(R) Core(TM) i7-12650H × 16, RAM 15.7 GB |
| Client | Chromium (Playwright), new profile, empty cache, 1440 × 900 |
| Network | emulated 10 Mbit/s down, 2 Mbit/s up, 50 ms latency |
| Basemap | "No basemap": tiles from the external provider are excluded (tech spec §8) |
| Runs | 5, median reported |

| Measurement (ms) | Runs | Median | Limit |
|---|---|---|---|
| Page load: navigation → map has all points and the tiles show the counts (NFR-002, limit 3000) | 3840 / 3814 / 3819 / 3998 / 3941 | **3840** | reported |
| Search: input change → list count, map and tiles agree (NFR-014, limit 2000) | 1128 / 1112 / 1149 / 1109 / 1000 | **1112** | reported |
| Filter: status tile click → list count and map agree (NFR-014, limit 2000) | 300 / 353 / 309 / 290 / 299 | **300** | reported |
| List: first page of rows (FR-016 AC2) | 2599 / 2580 / 2580 / 2578 / 2559 | **2580** | reported |
| Server alone: GET /api/assets?q= (no network emulation) | 625 / 655 / 668 / 684 / 643 | **655** | reported |

At the larger volume (NFR-015) the numbers are measured and documented; they are not a pass / fail limit.
