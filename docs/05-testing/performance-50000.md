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
| Page load: navigation → map has all points and the tiles show the counts (NFR-002, limit 3000) | 3894 / 3973 / 3902 / 3956 / 3903 | **3903** | reported |
| Search: input change → list count, map and tiles agree (NFR-014, limit 2000) | 1047 / 1189 / 1204 / 1078 / 1169 | **1169** | reported |
| Filter: status tile click → list count and map agree (NFR-014, limit 2000) | 207 / 299 / 319 / 212 / 297 | **297** | reported |
| List: first page of rows (FR-016 AC2) | 2601 / 2613 / 2596 / 2592 / 2595 | **2596** | reported |
| Server alone: GET /api/assets?q= (no network emulation) | 786 / 685 / 692 / 703 / 683 | **692** | reported |

At the larger volume (NFR-015) the numbers are measured and documented; they are not a pass / fail limit.
