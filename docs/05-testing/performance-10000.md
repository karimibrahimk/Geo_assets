# Performance report — 10,000 assets

| | |
|---|---|
| Date | 2026-12-14 |
| Data | `seed --assets 10000 --users 50`: 10000 active assets (+ archived), 50 accounts, 10000 counted on the map |
| Server | published build run from source on this machine; CPU 12th Gen Intel(R) Core(TM) i7-12650H × 16, RAM 15.7 GB |
| Client | Chromium (Playwright), new profile, empty cache, 1440 × 900 |
| Network | emulated 10 Mbit/s down, 2 Mbit/s up, 50 ms latency |
| Basemap | "No basemap": tiles from the external provider are excluded (tech spec §8) |
| Runs | 5, median reported |

| Measurement (ms) | Runs | Median | Limit |
|---|---|---|---|
| Page load: navigation → map has all points and the tiles show the counts (NFR-002, limit 3000) | 2211 / 2215 / 2228 / 2205 / 2162 | **2211** | PASS |
| Search: input change → list count, map and tiles agree (NFR-014, limit 2000) | 414 / 430 / 421 / 397 / 405 | **414** | PASS |
| Filter: status tile click → list count and map agree (NFR-014, limit 2000) | 160 / 145 / 152 / 135 / 154 | **152** | PASS |
| List: first page of rows (FR-016 AC2) | 1062 / 1056 / 1036 / 1065 / 1042 | **1056** | PASS |
| Server alone: GET /api/assets?q= (no network emulation) | 34 / 37 / 39 / 32 / 45 | **37** | reported |

Pass = median ≤ 3 s (page load) and ≤ 2 s (search / filter) at the initial volume (tech spec §8).
