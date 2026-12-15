# Bugs found in Phase 05

This repository has no GitHub remote, so issues cannot be opened here. Each bug is recorded in this file with the same fields the `qa-tester` skill asks for (title, severity, feature, task, TC, steps, expected / actual, evidence, recommendation). When a remote exists, each row becomes an issue with label `bug` and its severity label. States: `Open` → `Fixed – awaiting retest` → `Closed` (by QA only, after the retest).

| ID | Severity | Title | Feature / Task / TC | State |
|---|---|---|---|---|
| BUG-05 | P2 | On a tablet (768–1023 px) the top bar is squeezed: icons run into the labels and "Dashboard" wraps (found by the extra hunt after BUG-04) | F-06 · T-03 · FR-060 | **Closed** (retest below) |
| BUG-04 | P1 | The layers and basemap pop-ups open outside the screen in Arabic, so the buttons look dead (found by the project owner) | F-04 · T-13 · FR-031 | **Closed** (retest 2026-12-15, below) |
| BUG-03 | P2 | On a desktop the zoom and map-tool buttons sit on top of the KPI tiles (found by the project owner when using the app, after the release candidate) | F-04 · T-13 · FR-031, NFR-006 | **Closed** (retest 2026-12-15, below) |
| BUG-02 | P2 | On a phone the map is hidden under the panels; on a desktop the first view ignores the free area (north under the figures, south edge cut) | F-04 · T-13, T-29 · NFR-006, FR-031 | **Closed** (retest in `test-report.md`) |
| BUG-01 | P1 | Sign-in accepts a username or password of any size, and keeps every failed username in memory for ever | F-01 · T-04 · NFR-003, SEC-01 | **Closed** (retest in `test-report.md`) |

## BUG-01 — Sign-in input is unbounded (P1)
- **Found by:** the independent security review in Phase 05 (read-only review of `src/server`), then confirmed by reading the code.
- **Why P1:** an anonymous caller can exhaust memory and the thread pool. No data is exposed or lost, so it is not P0; the requirement NFR-003 (protected, robust access) is not met until fixed.
- **Steps:** `POST /api/session` repeatedly with a new username of about 1 MB each time (the body limit was Fastify's default 1 MiB).
- **Expected:** a username longer than 30 characters or a password longer than 128 cannot belong to any account (BR-05, ADR-0007), so it is refused at once with the generic answer, nothing is hashed or remembered, and the sign-in table cannot grow without limit.
- **Actual:** every request ran a PBKDF2 verification against a dummy hash and stored `USERNAME|ip` in the in-memory throttle table, which was emptied only when the same key was looked up again. Failed usernames were also logged whole.
- **Fix:** length check before any work (`routes/auth.ts`; the password is counted in characters as at creation); throttle table capped at `MAX_KEYS = 10,000` (expired keys first, then the oldest); JSON body limit 256 KiB (`app.ts`). Test first (it failed before the fix): `tests/server/api/signin-limits.test.ts`.
- **Retest:** `signin-limits.test.ts` (6 tests) and the other mandatory TCs of the touched FRs (FR-001 AC1–AC5, SEC-01) — see `test-report.md`.

## BUG-02 — The first map view does not show the Kingdom (P2)
- **Found by:** QA, while taking the NFR-006 screenshots (a human look at the picture; no automated test looked at it).
- **Why P2:** the map still works and the Admin can collapse the filter panel, but FR-031 / NFR-006 ("the map opens on Saudi Arabia and covers it well") is not met on a phone, and only just on a desktop.
- **Steps:** open `/assets` at 390 × 844 (phone) and at 1440 × 900.
- **Expected:** phone: the map above the panels (design rule below 1024 px: "map on top, panels stack under it"); desktop: the Kingdom fitted into the area not covered by the floating panels (house style §2).
- **Actual:** phone: the map was only 240 px tall and lay under the stacked panels, so almost nothing of it was visible; desktop: first zoom 5.2 ignored the padding, the north was under the figures and the south edge was cut.
- **Cause:** (1) my own earlier fix `.stage .map-root{position:absolute;inset:0}` (made so MapLibre's stylesheet could not collapse the map) also beat the phone rule `.map-root{position:relative;height:58vh}`; (2) the free-area padding was applied after the map had already fitted the bounds, and never refitted.
- **Fix:** a phone rule after the general one (`styles/app.css`); `MapView` refits the Kingdom when the free area changes, until the user or a "show on map" call has moved the map. Tests first (both failed before): `tests/e2e/qa-gaps.spec.ts` (BUG-02, two tests).
- **Retest:** the two tests, `responsive.spec`, and the screenshots `evidence/map-opens-on-ksa-*.png` retaken on the fixed build.

## Findings that are not bugs of this release (known issues, P3)
- **KI-01 (P3):** sessions have an 8-hour idle limit (ADR-0007) but no absolute lifetime, and rows of sessions that are never presented again are not swept. A token stolen and used at least every 8 hours stays valid until sign-out or deactivation. Not exploitable on its own; a design choice of ADR-0007. **Accepted on 2026-12-15** (stated by the project owner on behalf of the BO; no change request).
- **KI-02 (P3):** an image upload is held in memory (at most 5 MB) and decoded (up to 50 MP). Only Admins can reach it. A burst of simultaneous uploads from several Admins could use a lot of memory. Not changed: within the volumes of the brief (a few Admins). **Accepted on 2026-12-15** (stated by the project owner on behalf of the BO; no change request).

## BUG-03 — Map buttons overlap the floating panels (P2)
- **Found by:** the project owner, using the running app at desktop width. **Missed by QA:** the tests checked that the buttons exist and work (`hit-test OK`), none checked that they do not sit on the panels, and the screenshots looked at were the opening view of the map, not the controls.
- **Steps:** sign in, open `/assets` at 1440 × 900 (or 1024).
- **Expected:** house style §2: the map tools live in the free area, below the top row of KPI tiles.
- **Actual:** the zoom buttons were drawn over the first KPI tile and the layers / basemap / home buttons under it.
- **Cause:** `AssetMap` computed the free-area padding for the map but never published it as the CSS variables `--map-inset-*` that `app.css` uses to place the controls, so the controls stayed at 0.
- **Fix:** `AssetMap.tsx` sets (and below 1024 px removes) `--map-inset-top/bottom/left/right` on the stage. Test first (failed before the fix): `qa-gaps.spec.ts` BUG-03.
- **Retest so far:** BUG-03 test, `npm run check` (320 / 320), Chromium E2E 104 / 104, screenshot at 1440 × 900. The browser matrix has not been re-run; this bug stays `Fixed – awaiting retest` until it is, and the tag `v1.0.0` does not contain the fix.

## BUG-04 — Layers and basemap pop-ups open off-screen in Arabic (P1)
- **Found by:** the project owner, clicking the map tools ("the buttons do not work"). **Missed by QA:** the tests asserted the pop-up was `visible`, which Playwright also reports for an element outside the viewport, and the Arabic layout was never opened at the pop-up's position.
- **Why P1:** FR-031 map tools (layers, basemap choice) cannot be used at all in the default language: the main flow of F-04 is blocked.
- **Steps:** sign in (Arabic is the default), open `/assets`, click the layers or the basemap button.
- **Expected:** the pop-up opens next to the button, inside the screen.
- **Actual:** it opened at x = −230 px (−286 px for the gallery); only English (LTR) worked.
- **Cause:** `.pop{inset-inline-start:39px}` is relative to the writing direction, but the column of buttons is a fixed left-hand column (`.mapcol` is `direction:ltr` and placed with `left`), so in RTL the pop-up was placed 39 px from the column's right edge, to the left of the screen.
- **Fix:** `.pop{left:39px}` in `styles/app.css`. Tests first (failed before the fix, Arabic only): `qa-gaps.spec.ts` BUG-04 (ar / en × 1440 / 390 px, uses the pop-up with real clicks). New safety net for the whole class of defect: `tests/e2e/usability.spec.ts` (every control of every screen is reachable by a click and does not overlap another control; pop-ups and the drawer open inside the screen; Admin and Viewer, ar and en, 1440 / 1024 / 390 px). Checked by re-introducing both defects: the tests fail.
- **Retest so far:** the above on Chromium; the matrix is still to be re-run, and `v1.0.0` does not contain the fix.

## Retest of BUG-03 and BUG-04 (2026-12-15, commit after `13e654e`)
- Browser matrix on the fixed build: **666 / 666 passed** (Chromium, Firefox, WebKit, Chrome, Edge, phone viewport), including the new BUG-03 / BUG-04 tests and the 24-test usability sweep per browser.
- Vitest 320 / 320; `tsc` and ESLint clean.
- Real-browser journey (`scripts/qa-journey.cjs`, real map tiles, no mocks), Admin and Viewer: **39 / 39** steps (map, zoom, home, layers, basemap, combined filters, status tiles, date range, list, details, search, drawer, dashboard totals, language / theme, phone size, categories, add asset with the map picker, nearby warning, edit, image upload and removal, archive, users create / reset / deactivate, sign-out, Viewer refused in the UI and by the server). Screenshots and the JSON result are kept outside the repository (scratch folder); rerun the script to regenerate.
- Both defects were re-introduced on purpose and the new tests failed, so they detect the defects.
- `v1.0.0` does not contain these fixes. A new build and tag (`v1.0.1`) is needed to ship them.

## BUG-05 — Top bar squeezed at tablet width (P2)
- **Found by:** an extra hunt the owner asked for after BUG-04: every screen, light and dark, Arabic and English, at 320, 768 and 1920 px (overlap, off-screen, small targets, sideways scroll) and a look at the screenshots.
- **Steps:** sign in, open `/assets/list` at 768 × 1024.
- **Actual:** the top-bar links were narrower than their content (icon over the text, "لوحة المؤشرات" on two lines). The matrix had only 1440, 1024 and 390 px, so 768–1023 px was never looked at.
- **Fix:** `.nav a{white-space:nowrap;flex-shrink:0}` and, for 768–1023 px, smaller gaps and no full user name in the bar (`styles/app.css`). Test first (failed before): `usability.spec.ts` now includes 768 px and a "nav link is squeezed" rule.
- **Retest (2026-12-15):** full matrix on the fixed build 705 passed, 1 failed: `categories.spec.ts` FR-023 on WebKit (the row was still there after 5 s under load); the same test passed 3 of 3 times alone, so it is recorded as a load flake of an unrelated test, not as a pass. Vitest 320 / 320. Also fixed on the way: row actions in tables no longer break in the middle of a link (`td a{white-space:nowrap}`), and the sweep now compares the line boxes of wrapped links and waits for the map before measuring.

## Known issues found by the same hunt (not fixed, P3)
- **KI-03:** the "Details / Show on map / Edit" links in the asset list rows are 19 px high (below the 24 px minimum target size of WCAG 2.2, 2.5.8), and wrap onto two lines at tablet width. Usable but small; a button style for row actions would fix it. Needs the owner's decision (visual change).
- **KI-04:** the breadcrumb link on the Add / Edit asset screens is 19 px high (same reason).
- Not covered by any test yet: keyboard-only use of each pop-up, 200 % zoom, a very long asset name in the cards and the list, and real Safari.
