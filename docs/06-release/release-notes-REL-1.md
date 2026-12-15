# Release notes — REL-1 · GeoAssets v1.0.0

| | |
|---|---|
| Release | REL-1, git tag `v1.0.0` |
| Date | 2026-12-15 |
| Built from | the commit the tag points to (see `git show v1.0.0`) |
| Package | `release/geoassets-1.0.0.zip`, 41,094,909 bytes, SHA-256 `9ef24a800ca277847872053b0ab5f21f4a42247f4d8371f388c65d90cd2a35e6` (built with `node scripts/package.cjs`; Windows x64 build — see "Platform"; the zip is a build output and is not committed) |
| Tested on | Node.js 22.23.3 · Chrome 159, Edge 159, Firefox, WebKit, phone viewport · QA report `docs/05-testing/test-report.md` |
| Gates | G1 spec signed off · G2 design approved · G3 plan approved (DEC-53; CR-03 back end on Node.js + SQLite, DEC-59) · G4 core PASS · **G5 PASS** · G6 (this release) |

## What is in this release
A map-based asset inventory for a public-utilities organization: register field assets on a map, find them, and see simple counts. Arabic (default, right-to-left) and English; desktop and phone browsers.

| Feature | Requirements shipped | In short |
|---|---|---|
| F-01 Sign-in & users | FR-001 … FR-009 | Sign-in by username and password; Admin and Viewer roles; Admin creates, edits, deactivates and reactivates users and resets passwords; no self-registration, no deletion; the last Admin cannot be removed |
| F-02 Assets | FR-010 … FR-018 | Register, edit, archive ("delete") assets; generated permanent numbers (`A-000001`…); registration date in Riyadh time; three statuses; one optional JPG / PNG image up to 5 MB (hidden data such as GPS is removed, orientation kept); asset list with paging |
| F-03 Categories | FR-020 … FR-024 | Arabic + English names, uniqueness rules, rename, delete only when never used; demo categories (light poles, trees, guide signs) |
| F-04 Map | FR-030 … FR-036, **FR-037 (optional, included)** | Pick a location on the map; all active assets with clusters; status symbols and legend; details card; search (Arabic letter forms, diacritics, English case) and filters shared by map and list; nearby-asset warning within 10 m; locations outside Saudi Arabia refused; "my location" button |
| F-05 Dashboard | FR-040 … FR-042 | Total, per category, per status |
| F-06 Bilingual | FR-050, FR-051 | Arabic / English switch remembered per device; dates DD/MM/YYYY |
| F-07 Responsive | FR-060 | Desktop and phone layouts; a clear offline message that keeps the form input |
| Cross-cutting | NFR-001 … NFR-015 | Server-side authorization on every request; hashed passwords; security headers; operational and security logs; concurrent-edit protection (a second save on changed data is refused with a way to review and retry); accessibility basics; measured performance |

Counts of the verification: 146 test cases (143 mandatory) all PASS; 320 unit / API tests; 521 browser tests across five desktop browsers and a phone viewport; independent security review. Measured at 10,000 assets: page load 2.2 s (limit 3 s), search 0.43 s and filter 0.16 s (limit 2 s). At 50,000 assets and 250 accounts: load 3.8 s, search 1.1 s (documented, no limit).

## Not delivered or not included
| Item | Status |
|---|---|
| **Satellite basemap** (T-39, DEC-55) | Code is in and tested with a simulated provider; **not tested with a real Esri key** (the key needs an account opened by the Business Owner or team lead). Without `ESRI_API_KEY` the option is hidden and the streets map is used. Not a functional requirement |
| **Real Safari** | Not tested (needs a Mac or iPhone; the user left it out). WebKit was tested as a stand-in and is **not** counted as Safari (DEC-51) |
| Arabic place labels on the basemap | Drawn with unjoined letters until a right-to-left text plugin is approved (a new dependency). The application's own texts are correct |
| Future Enhancements (not in v1) | FE-01 … FE-15 (`docs/01-business/future-enhancements.md`), for example status history, audit screen, import / export, offline use, place search, archived-assets screen, self-service password change; and CR-01 (category icons), CR-02 (multi-select filters) in `docs/future-enhancements.md` |
| De-scoped requirements | none: every MUST requirement is delivered |

## Bugs closed in this release (found by QA before release)
GitHub Issues were not available (the repository has no remote); the bugs are recorded in `docs/05-testing/bugs.md`, each closed after a passing retest.

| ID | Severity | Summary |
|---|---|---|
| BUG-01 | P1 | Sign-in accepted a username or password of any size and remembered every failed username (memory exhaustion by an anonymous caller). Fixed |
| BUG-02 | P2 | On a phone the first map view was hidden under the panels; on desktop it ignored the free area. Fixed |

## Known issues (P3, to be accepted by the Business Owner)
| ID | Issue |
|---|---|
| KI-01 | Sessions end after 8 hours without activity (ADR-0007) but have no absolute lifetime, and abandoned session rows are not removed. A stolen session token that is used at least every 8 hours stays valid until sign-out or deactivation |
| KI-02 | An image upload is held in memory (up to 5 MB) and decoded (up to 50 megapixels). A burst of simultaneous uploads by several Admins could use a lot of memory |

Also stated in the run guide: the sign-in throttle is in memory (a restart clears it); the border follows the coastline, so an offshore point is refused (ADR-0006).

## Platform
The delivery package contains the image library `sharp`, which comes with a native part for one operating system and CPU. This package was built on **Windows x64**. For Linux or macOS build the package on that kind of machine (`node scripts/package.cjs`) or follow the note in run guide section 1.

## How to run it
`docs/06-release/run-guide.md` (also inside the zip as `RUN-GUIDE.md`): prerequisites, install, create the first Admin (there is no default password), optional demo data, settings, reverse proxy and HTTPS, backup, upgrade, troubleshooting.

## Third-party material
Application packages are listed in `package.json` (Fastify, `@fastify/*`, `pino-roll`, React, React Router, MapLibre GL JS, `sharp` (Apache-2.0, prebuilt libvips under LGPL-3.0), Turf point-in-polygon, Bootstrap Icons, Tajawal font): permissive licences, checked when each was added. Data: the Saudi Arabia border (geoBoundaries, CC BY 4.0, `data/README.md`); the common-password list (SecLists, MIT, `src/server/data/common-passwords.LICENSE.md`); map tiles from OpenFreeMap / OpenStreetMap contributors (attribution is shown on the map).

## Decisions still open (not blocking the release)
- The Node.js runtime for delivery (24 or 26 LTS); this release was tested on 22.23.3 and requires 22 or newer.
- Whether to approve the optional right-to-left text plugin for map labels.
- The Esri account and key for the satellite basemap.
- The Business Owner's acceptance of KI-01 and KI-02.
