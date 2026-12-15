# Release notes — REL-2 · GeoAssets v1.0.1

| | |
|---|---|
| Release | REL-2, git tag `v1.0.1` (a fix release for REL-1 / `v1.0.0`; no new features, no new dependencies) |
| Date | 2026-12-15 |
| Package | `release/geoassets-1.0.1.zip`, 41,095,019 bytes, SHA-256 `fd1d98fe1b1d1b016792fd9817426b3757043ed465da31c7face8fa7dba060ad` (built with `node scripts/package.cjs`; Windows x64; the zip is a build output and is not committed) |
| Tested on | Node.js 22.23.3 · Chrome 159, Edge 159, Firefox, WebKit (not Safari), phone viewport |
| Replaces | `v1.0.0`. Install, settings and data are unchanged: stop the app, unzip the new package into a new folder, point `DATA_DIR` at the existing data, run `migrate` (there is no new migration), start |

## What changed
Three defects were found by the project owner and by an extra hunt after REL-1, all in the map and layout screens. Each was fixed test-first and retested.

| ID | Severity | Summary |
|---|---|---|
| BUG-04 | P1 | The layers and basemap pop-ups opened outside the screen in Arabic (the default language), so the two map tools looked dead. Fixed |
| BUG-03 | P2 | On desktop the zoom and map-tool buttons were drawn over the KPI tiles. Fixed |
| BUG-05 | P2 | On tablets (768–1023 px) the top bar was squeezed, icons ran into the labels. Fixed |
| — | polish | A row action in a table ("Details / Show on map / Edit") no longer breaks in the middle of its own words |

Details, causes and retests: `docs/05-testing/bugs.md`.

## How it was verified
- Vitest 320 / 320; `tsc` and ESLint clean.
- Browser matrix (Chromium, Firefox, WebKit, Chrome, Edge, phone): 705 passed, 1 failed. The one failure is an unrelated test (`categories.spec.ts`, FR-023, WebKit) that timed out under load and passed 3 of 3 times when run alone; it is listed here, not counted as a pass.
- New tests: a usability sweep over every screen (nothing covered or overlapping, pop-ups and the drawer inside the screen, no squeezed navigation) for Admin and Viewer, Arabic and English, at 1440 / 1024 / 768 / 390 px; checked by re-introducing the defects (the tests fail).
- A real-browser walk with real map tiles for Admin and Viewer (`scripts/qa-journey.cjs`): 39 / 39 steps.
- The package was unzipped into an empty folder and run following the run guide: all checks passed (`docs/05-testing/evidence/package-clean-run.txt`); the fixed styles are in the package.

## Known issues (not fixed)
| ID | Issue |
|---|---|
| KI-01, KI-02 | As in REL-1 (accepted 2026-12-15) |
| KI-03, KI-04 | P3. Row links in the asset list and the breadcrumb link on the Add / Edit screens are 19 px high, below the 24 px minimum target size of WCAG 2.2 (2.5.8). Usable but small; making them buttons changes the look, so it needs the owner's decision |
| Not tested | Real Safari; keyboard-only use of every pop-up; 200 % zoom. Everything listed as not delivered in REL-1 (Esri satellite basemap, Arabic basemap labels) is unchanged |

## Decisions still open (not blocking)
Node.js runtime for delivery (24 or 26 LTS; tested on 22.23.3), the optional right-to-left text plugin for map labels, the Esri account and key, and KI-03 / KI-04.
