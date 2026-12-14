# Implementation notes (Phase 04)

What was built per task, deviations from the plan and why, and evidence. Status lives in
`docs/traceability-matrix.md` §E; this file holds the details behind it.

## CR-03 — rebuild on Node.js + SQLite (2026-12-14, DEC-59, ADR-0019)
The manager approved moving the back end to Node.js (Fastify, TypeScript) and the database to SQLite. The .NET build of
T-01 and T-02 (sections further down, kept as history) was removed from the repository in the T-01 rebuild commit; it
stays in git history (`cbfbbe0`, `bee29ab`). Kept unchanged: `src/client`, `shared/`, `data/` with its hash, Playwright.

## T-01 (Node.js) — Runnable project skeleton (2026-12-14)

**Built**
- `src/server/`: `main.ts` (start, stop, version in the log), `app.ts` (Fastify; `/api` group; error handler →
  `application/problem+json` with `code` + `traceId`, never a stack (P-08); unknown `/api/*` → 404 problem; other GET
  paths → SPA `index.html`), `config.ts` (environment variables only), `logging/` (pino + pino-roll: JSON lines in
  `LOG_DIR/app.YYYY-MM-DD.N.json`, daily, 30 kept, cookie and authorization headers redacted; fixed event ids, ADR-0011),
  `routes/health.ts`, `testing/routes.ts` (P-13).
- `src/common/rules.ts`: the one reader of `shared/rules.json`, used by the server and the client (P-14).
- Builds: `vite build` → `dist/client`; `tsc -p tsconfig.build-server.json` → `dist/server` (`npm start` runs it).
  Development runs the `.ts` files directly (`npm run dev:server`, Node type stripping; no extra tool).
- Tests: Vitest for client, common and server (`vitest.config.ts`); API tests through Fastify `inject()` with a
  temporary folder per test file (`tests/server/helpers/test-app.ts`). Playwright starts the server from source with
  the test routes on and its own data / log folders under `test-results/`.
- Removed: the .NET solution, `src/GeoAssets.Api`, `tests/GeoAssets.Tests`, `Directory.Build.props`, `dotnet-tools.json`.

**Evidence**
| Check | Result |
|---|---|
| `npm run check` | tsc (client, node, server) + ESLint clean; Vitest **6 passed**, 3 runs in a row (health 200; forced error → 500 `SERVER_ERROR` + `traceId`, no message or stack in the body, the log line has event 2000, the same `traceId` and the stack; unknown API route → 404 problem; cookie value never in the logs; rules parity; username pattern) |
| `npm run test:e2e` | 2 passed (the Node process serves the built SPA and `/api/health` 200; a deep link falls back to the SPA) |
| `npm run build` + `npm start` (port 5090) | health 200; `/assets/123` → `index.html`; `/` 200 `text/html`; `/api/_test/throw` → 404 problem |
| Test routes absent from delivery | `dist/` has 0 files under `testing/` and 0 occurrences of `_test`. Started with `GEOASSETS_TEST_ROUTES=1`, the built app **refuses to start** (module not found): it fails closed |
| `npm audit --omit=dev --audit-level=high` | 0 vulnerabilities |

**Deviations and choices**
- Packages added (approved 2026-12-14, ADR-0019): `fastify` 5.12.9, `@fastify/static` 11.0.0, `pino-roll` 4.0.0 (exact
  versions). `@fastify/cookie` and `@turf/boolean-point-in-polygon` come with the tasks that use them (T-04, T-02).
- **pino-roll 4.0.0 ignores its `extension` option** (it takes the extension from the file name), so the name is
  `app.json`. pino-roll has no type definitions: a small declaration covers the options we use.
- **Log writes are synchronous** (`sync: true`): low volume, no line lost on a crash, and tests can read a line as soon
  as the request ends.
- Request log lines carry the request id as `reqId`; the error line also has `traceId` (the same value), which the
  client sees. Fastify's `requestIdLogLabel` is deprecated in 5.12, so it is not used.
- No vendored type stripping tool: Node 22.23 runs `.ts` with erasable syntax only (`erasableSyntaxOnly` in
  `tsconfig.server.json`); `rewriteRelativeImportExtensions` makes the compiled build import `.js`.

## T-02 (SQLite) — Database, migrations, seed and test builders (2026-12-14)

**Built**
- `src/server/db/`: `database.ts` (`node:sqlite`; WAL, `foreign_keys = ON`, `busy_timeout` 5 s; `inTransaction` =
  `BEGIN IMMEDIATE` … `COMMIT` / `ROLLBACK`; `migrate` / `pendingMigrations` with a `_migrations` table),
  `migrations.ts` (`0001_initial`, kept as code so the delivery build carries it), `asset-numbers.ts` (counter row,
  only inside a transaction), `constraints.ts` (SQLite codes 2067 UNIQUE, 787 FOREIGN KEY, 275 CHECK).
- Schema as tech spec §3, mapped by ADR-0019: STRICT tables; `UsernameKey` / `NameEnKey` (upper-case) unique; `NameAr`
  unique with the BINARY collation (exact text); CHECKs on `Role`, `Status`, `Active`, `Archived`; FKs NO ACTION;
  `REAL` coordinates rounded to 7 decimals by the code; the 3 asset indexes plus `CategoryId` (FK lookups); filtered
  unique `CreateRequestId`; `Counters` row `asset`.
- `buildApp` refuses to start while a migration is pending (log event 1003; the process prints the reason and exits 1).
- CLI (`npm run cli -- migrate | seed [--assets N] [--users N]`; delivery: `node dist/server/src/server/main.js …`):
  same behaviour and output as the .NET version (3 FR-024 categories once, demo `admin` / `viewer` once with a
  generated password printed once, N active + N/20 archived assets near 16 cities, every point inside the border).
- Domain: `src/common/fold.ts` (one implementation for server and client), `domain/asset-number.ts`, `domain/clock.ts`
  (`Clock`, Riyadh date through `Intl`), `domain/ksa-border.ts` (turf, bounding box first), `auth/passwords.ts`
  (`node:crypto` PBKDF2-SHA512 220,000, format `pbkdf2-sha512$220000$salt$hash`).
- Test builders (P-13): `src/server/testing/test-data.ts` (`TestData.user / category / asset`) used by the API tests and
  by the test-only routes `POST /api/_test/{users,categories,assets}`.

**Evidence**
| Check | Result |
|---|---|
| `npm run check` | tsc + ESLint clean; Vitest **57 passed**, 3 runs in a row: UNIQUE username in any case; `NameAr` exact (أ ≠ ا); `NameEnKey` any case; FK missing category; category in use (archived asset) cannot be deleted; CHECK status `BAD` and role `OWNER`; STRICT refuses text in `Lat` (3091); migrate twice = no change; refuse start with a pending migration (+ log 1003); number format and +1; number only inside a transaction and a rollback gives it back; 8 creates over two connections distinct; test routes; seed refused before migrate, bad arguments exit 2; seed twice: 3 categories AR+EN once, demo users once, 80 + 4 assets inside KSA with correct `SearchKey` and 7 decimals, no hash printed; 13 fold vectors; 11 KSA points; number format; Riyadh date 23:59 / 00:01; hash format, verify, random salt |
| `npm run cli -- migrate` ×2 (dev `data/geoassets.db`) | "Applied 1 migration(s): 0001_initial", then "No pending migrations; the database is up to date." |
| `npm run cli -- seed --assets 10000 --users 48` | **10,000 active + 500 archived in 8.2 s**; numbers `A-000001…A-010500`; 50 accounts (6 Admins); status 8,361 / 1,618 / 521; Arabic names stored correctly |
| `npm run test:e2e` | 2 passed (the server migrates its own E2E database, then starts) |
| Delivery build | `dist/` has no `testing/` file and no `_test` / `test-data` text; the built app serves `/api/health` 200 on the seeded database and **refuses to start** on a new database ("pending migrations … Run 'migrate' first.", exit 1) |

**Deviations and choices**
- The same pulled-forward work as in the .NET T-02 (fold for T-23, KSA check for T-17, password hashing for T-04).
- The coastline finding of the .NET T-02 stands (same polygon, same vectors pass).
- `node:sqlite` prints an ExperimentalWarning on Node 22; the npm scripts and the Playwright server pass
  `--disable-warning=ExperimentalWarning`. Vitest still shows it once per worker (no effect on results).
- Package added (approved 2026-12-14): `@turf/boolean-point-in-polygon` 7.5.1.

## T-03 — App shell, design tokens, language and theme (2026-12-14)

**Built**
- `src/client/styles/app.css`: the approved prototype CSS ported unchanged (tokens light / dark, logical properties,
  shell, drawer, responsive rules); only the prototype's review note and control panel are left out.
- Font and icons bundled (ADR-0020, approved by the user): `@fontsource/tajawal` 5.3.1 (weights 400 / 500 / 700 / 800)
  and `bootstrap-icons` 1.13.2. `react-router` 8.5.4 (MIT) for routes, as ADR-0002 lists.
- `i18n/`: typed dictionaries per feature (`shell.ts` with `ar` and `en: typeof ar`), `I18nProvider`, `t()`;
  `lang` / `dir` on `<html>` before the first paint; choice kept in `localStorage` `ga-lang` (BR-18).
- `shell/`: `AppShell` (top bar: brand, navigation by role, appearance, language, user; mobile bottom bar
  Assets · Dashboard · More for Admins) and `CanvasShell` for the map page (no top bar; drawer from the title-card menu
  button, focus to the first entry, Escape / scrim close and return focus, `inert` while closed). Appearance in
  `ga-theme`, the device setting first (DD-07).
- `session.tsx`: the user from `GET /api/me` (T-04 adds the route, sign-in and sign-out); navigation from `navFor(role)`.
- Routes: `/assets` (map canvas), `/dashboard`, `/categories`, `/users`, `/more` (Admin pages show the FR-003 AC3
  "no access" page to others), unknown → `/assets`. Each screen's content comes in its own task.

**Evidence**
| Check | Result |
|---|---|
| `npm run check` | Vitest **64 passed** (new: navigation by role Admin / Viewer / none; language default, saved, invalid value; same keys in both dictionaries, no empty text; appearance device then saved; avatar initials) |
| `npm run test:e2e` | **6 passed**: first visit Arabic RTL; switch → English LTR, labels change; reload → still English; appearance kept after reload; map page has no top bar, drawer opens with focus on the first entry and closes with Escape returning focus; Tajawal loaded and **no request leaves our origin** |
| Screenshots (scratchpad, compared with the prototype) | dashboard AR light, EN dark, AR mobile 390 px with the bottom bar, map page with the drawer open |

**Deviations and choices**
- FR-003 AC2 ("a Viewer's navigation has no Categories or Users") is unit-tested through `navFor`; its E2E needs a
  signed-in Viewer and is added with T-04 (the task's listed test dependency).
- The no-connection banner of SCR-02 belongs to FR-060 (T-28); it is not built here.
- `<div id="app">` replaces `#root` so the ported CSS (`#app` flex column) applies unchanged.

## T-04 — Sign in and sign out (2026-12-14)

**Built**
- `@fastify/cookie` 11.1.5 (approved with the M0 server packages).
- `routes/auth.ts`:
  - `POST /api/session` trims the username and looks it up by `UsernameKey` (any letter case); the password is never trimmed.
  - Unknown user, wrong password and deactivated account get one identical `401 SIGNIN_FAILED`. Unknown users are checked against a dummy hash so the timing matches.
  - On success a 256-bit token is created; only its SHA-256 is stored (`auth/sessions.ts`). Cookie `ga_sid`: HttpOnly, SameSite=Strict, Secure unless the host is localhost (ADR-0007).
  - `DELETE /api/session` deletes the row and clears the cookie (204). `GET /api/me` returns the user or `401 SESSION_ENDED`.
- `auth/throttle.ts`: in memory, 10 failures per (username key, IP) within 15 minutes; the 11th attempt gets the same 401, even with the right password.
- CSRF (ADR-0007): a change request with a body must be `application/json`, otherwise `415 UNSUPPORTED_MEDIA`.
- Log events: 3000 SignInSucceeded, 3001 SignInFailed, 3002 SignInThrottled, 3003 SignedOut. Cookie and authorization headers are redacted.
- Client:
  - `api.ts`, the one P-09 client: `ApiError` (code, field errors, traceId), `OfflineError`, 15 s timeout, a GET retried once, change requests never retried. A 401 `SESSION_ENDED` calls the sign-in handler unless the call is `quiet401`.
  - `session.tsx`: `signIn`, `signOut`, `ended`, `signedOut`.
  - `screens/SignIn.tsx` (SCR-01): field-level "required" messages, show / hide password, a busy state while signing in, the generic error, the input kept after a failure. There are no recovery or registration links.
  - `shell/OfflineBanner.tsx`; the shell sign-out button.
  - `RequireSignIn` sends a visitor to `/signin?next=…`; after sign-in they return to that page. After a deliberate sign-out they go to plain `/signin`.

**Evidence**
| Check | Result |
|---|---|
| `npm run check` | tsc + ESLint clean; Vitest **80 passed**. New server API tests: AC2 letter case and spaces; token hash only; AC3 case / space in the password refused; AC4 one identical answer for 3 failure kinds; 11th attempt refused; AC5 old session dead and row gone; `/me` 401; empty fields 400 with field codes, non-JSON 415; Secure cookie off localhost; no password or token in the logs. New `api.test.ts`: problem → ApiError, GET retry, no retry for changes and offline state, quiet 401, `SIGNIN_FAILED` is not "session ended". |
| `npm run test:e2e` | **12 passed**: AC1 visitor → sign-in, no recovery (FR-007 AC3) or registration (FR-008); AC2 letter case / spaces and return to the asked page; AC3 / AC4 the same generic message, input kept; required messages and show / hide; AC5 after sign-out protected pages need signing in, `/me` 401; FR-003 AC2 a Viewer has no Categories / Users, an Admin has both (left from T-03); the T-03 shell tests now sign in first. |
| Repeat runs | Vitest and Playwright each run 2 more times: all green, no flaky tests. |

**Deviations and choices**
- The "your session ended" banner on SCR-01 is wired to a 401 `SESSION_ENDED` from any non-quiet call (unit-tested). Its E2E waits for T-05, where sessions can actually expire (8 h idle limit); before T-05 no screen makes such a call.
- Found while testing: signing out from a protected page first redirected to `/signin?next=<that page>`, because the session was cleared before the navigation. Fixed with the `signedOut` flag; the E2E AC5 test caught it.

## T-05 — Server guard: current user, role and status on every request (2026-12-14)

**Built**
- `auth/guard.ts` (P-01a, ADR-0007, BR-02):
  - Every `/api` route declares `config.access`: `public`, `user` (the AnyUser policy) or `admin` (the Admin policy).
  - A route without a policy stops the app at start-up (fail closed).
  - The guard runs on every request after the cookie parser. It reads the session and the **current** user row with one query (`findSession`).
  - Refusals:
    - no session, or an unknown token → `401 SESSION_ENDED`;
    - a deactivated user → 401, and **all** their sessions are deleted;
    - idle for more than 8 h → 401, and the session row is deleted;
    - an Admin route called by a Viewer → `403 FORBIDDEN`, logged as event 3004 AccessDenied.
  - Every 401 from the guard also clears the cookie. `LastSeenAt` is written at most once a minute.
- Route registry: `app.routeRegistry` lists every `/api` route with its policy; the permission matrix test reads it.
- `GET /api/me` now relies on the guard (`user`).
- Test-only routes (P-13):
  - an Admin-only probe (`GET` / `POST /api/_test/admin-probe`), so the Admin policy is tested before the first management route (T-06) exists;
  - `PATCH /api/_test/users/:id`, so an E2E test can change a role or status.
- Client (UF-02, P-09):
  - the SPA reads `/me` again on every page change and after any `403 FORBIDDEN`, so a role change shows at the next action;
  - a deactivated user's next action reaches sign-in with "Your session ended" and `?next=` back to the page.

**Evidence**
| Check | Result |
|---|---|
| `npm run check` | tsc + ESLint clean; Vitest **93 passed**. New `guard.test.ts`: registry equals the reviewed table (4 product routes); a route without a policy fails start-up; the permission matrix (every route × anonymous / Viewer / Admin / deactivated, plus the Admin probe) matches; FR-003 AC4 a Viewer change request is refused with 403 and logged; FR-005 AC2 a role change applies at the next request, both ways; FR-006 AC2 a deactivated user gets 401, all sessions deleted, cookie cleared, and stays out after reactivation until signing in again; exactly 8 h idle works, longer has ended and the row is gone; `LastSeenAt` is not written within a minute, then written; activity every 7 h keeps a session past 8 h; a forged or empty token gets 401. New in `api.test.ts`: 403 calls the forbidden handler. |
| Mutation check | Turning off the Admin check fails 3 tests; turning off the idle limit fails the 8 h test. The tests catch real breakage. |
| `npm run test:e2e` | **14 passed**. New `guard.spec.ts`: FR-006 AC2 deactivated → next click goes to sign-in with the "session ended" banner, then reactivation and sign-in return to the page; FR-005 AC2 Viewer → Admin shows Users in the drawer at the next action, and Admin → Viewer removes it, with `/users` showing no access. This also closes the "session ended" E2E left from T-04. |
| Repeat runs | Vitest and Playwright each run 2 more times: all green. The delivery build has 0 testing files. |

**Deviations and choices**
- Policies are declared per route (`config.access`) rather than once per route group. The start-up check makes a missing policy impossible, and the matrix test makes every route's policy a reviewed line.
- Deleting all sessions when an Admin deactivates a user (in the same transaction, tech spec Sessions table) belongs to the deactivate service (T-07). The guard also deletes them at the user's next request, so FR-006 AC2 holds either way.

## T-06 — Users list and create user (2026-12-14)

**Built**
- Server (P-01, P-02, P-03):
  - `GET /api/users` and `POST /api/users`, both `admin` (BR-01). The list never carries a hash.
  - `common/user-rules.ts`: the field rules shared by the server and the screen (trim → required → length in code points → format; limits from `shared/rules.json`).
  - `domain/users.ts`: validation, uniqueness check on `UsernameKey`, hash, insert. A parallel create caught by the unique index → `409 DUPLICATE` on `username`.
  - Password policy (ADR-0007): 15–128 characters, never trimmed, refused if on the blocklist (`COMMON_PASSWORD`, case-insensitive).
  - New codes: `DUPLICATE`, field codes `INVALID_ROLE`, `COMMON_PASSWORD`; log event 4000 UserCreated (no secret).
- **Blocklist (Ask first, answered by the user 2026-12-14):** SecLists `Pwdb_top-1000000` (MIT), kept only entries of 15–128 printable ASCII characters, lower-cased: **5,317 entries** in `src/server/data/common-passwords.json`, with its licence note next to it. Shorter entries are already refused by the length rule.
- Client (SCR-09): `screens/Users.tsx` (list with loading, error + retry and empty states; "(you)" on the own row; Add-user dialog with red border, `aria-describedby`, focus to the first invalid field, input kept on any error); `components/Dialog.tsx` (native `<dialog>`, reused by T-07…T-12); `i18n/users.ts`. No email or mobile field; no Delete.

**Evidence**
| Check | Result |
|---|---|
| `npm run check` | tsc + ESLint clean; Vitest **105 passed** (2 further runs green). New `users.test.ts` (12): AC1 created Active and can sign in with the role; hash stored, never the text; AC2 `Ali` vs `ali` → 409; AC5/AC6 username 2 / 3 / 30 / 31 and Arabic, space, `@`, `!` refused, `. _ -` accepted; BR-17 `"  ali  "` stored as `ali`, inner spaces kept; AC3/BR-19 missing, spaces-only, 100 / 101 characters (code points); a refused create stores nothing; password 14 / 15 / 128 / 129, not trimmed, blocklist in any case; AC4 no extra fields; two parallel creates → 201 + 409; Viewer gets 403 on both routes. Guard matrix test now covers the 2 new routes. |
| `npm run test:e2e` | **22 passed**, 3 runs in a row. New `users.spec.ts` (8): Viewer no access; list with "(you)"; AC1 add + new user signs in as Admin; AC4 4 inputs, no email / mobile word; AC3 spaces-only + 101 characters, focus, `aria-invalid`; AC6 + AC5 boundaries; AC2 other-case duplicate, input kept; password too short / common; English texts. |

**Deviations and choices**
- The blocklist is JSON, not a text file, so the delivery build carries it without a copy step.
- Edit, deactivate and reset-password actions are not on the screen yet: they come with T-07…T-09 (the matrix keeps FR-005…FR-007 open).
- Defect caught by the linter before commit: loading state set inside an effect (react-hooks rule) → loading moved into the effect with a `reloads` counter.

## T-07, T-08, T-09 — Edit, deactivate / reactivate, reset password (2026-12-14)

**Built** (one slice, one commit: the three tasks share `domain/users.ts`, `routes/users.ts` and `Users.tsx`)
- T-07 `PATCH /api/users/:id` `{fullName, role, version}`: the body has no username. Own role change → `409 SELF_ACTION` (own name change is allowed, as in the approved prototype). Admin → Viewer checks the last active Admin inside the write transaction.
- T-08 `POST /api/users/:id/active` `{active, version}`: own deactivation → `SELF_ACTION`; the last active Admin → `409 LAST_ADMIN`; the user's sessions are deleted in the same transaction. Reactivation only sets the flag. There is no DELETE route (404).
- T-09 `POST /api/users/:id/password` `{password, version}`: same policy as create; own reset → `SELF_ACTION`; the target's sessions are kept; the log (event 4004) has who and whom, never the password.
- P-04: every change checks `Version` (`UPDATE … WHERE Version = ?`) → `409 STALE`; the screen shows a short message and refreshes the list (the full StaleDialog is T-37).
- P-05 on SQLite: `BEGIN IMMEDIATE` serialises writers, so the count of other active Admins and the update are one atomic step (ADR-0019 mapping of Serializable). Password hashing runs before the transaction.
- SCR-09: Edit, Reset password, Deactivate (confirm dialog) and Reactivate (direct) actions. The own row shows only Edit, with the role fixed text. New codes `SELF_ACTION`, `LAST_ADMIN`, `STALE`; log events 4001–4004.

**Evidence**
| Check | Result |
|---|---|
| `npm run check` | tsc + ESLint clean; Vitest **125 passed** (new `users-manage.test.ts`, 20): FR-005 AC1/AC3/AC4/AC5 (101 chars keeps the old value), role change applies at the next request (AC2), STALE, 404, 400; FR-006 AC1/AC3 sign-in off / on with the old password, sessions deleted and the open session gets 401, own deactivation refused, LAST_ADMIN, no DELETE / PUT; **parallel**: two Admins deactivate each other ×5 and demote each other ×5 → exactly one active Admin remains; FR-007 AC1/AC2/AC4, policy refusals change nothing, sessions kept, no password in the log; a Viewer gets 403 on all three routes. Guard matrix covers the 3 new routes. |
| `npm run test:e2e` | **30 passed**, 3 runs in a row. New `users-manage.spec.ts` (8): edit name and role with read-only username; 101 chars + focus; own row has no role field / deactivate / reset and the server refuses them; deactivate with confirmation then reactivate with the old password; no delete control; reset password (short refused, old fails, new works); stale edit → message, list refreshed, nothing overwritten; open session of a deactivated user gets 401. |

**Deviations and choices**
- **LAST_ADMIN is not reachable through the API by a single caller:** the caller is itself an active Admin and the target is someone else, so another active Admin always exists. The rule is tested at the service level with an actor that is not an active Admin (FR-006 AC5, BR-03) and by the parallel tests. QA should treat FR-006 AC5 as API/service-verified.
- The three tasks were committed together, not one by one (shared files); the matrix rows are marked Done together.
- Lint caught two non-null assertions in the E2E test; replaced by defaults.

## T-10, T-11, T-12 — Categories: list and add, rename, delete when never used (2026-12-14)

**Built** (M2, one slice, one commit: shared files)
- `GET /api/categories` (any signed-in user: forms and filters need it; `activeAssets` counts active assets only), `POST`, `PATCH /:id` (version-checked), `DELETE /:id` — changes are Admin only. `domain/categories.ts`, `routes/categories.ts`.
- Names: trimmed, 1–50 code points (P-02, shared `checkCategoryName`). Arabic name unique as exact text (binary index: أ ≠ ا); English unique ignoring case (`NameEnKey`); a rename excludes itself, so a case-only change passes. A parallel add caught by the index → `409 DUPLICATE` with the field.
- Delete: any asset (active or archived) → `409 CATEGORY_IN_USE` with the count in `params.assets`; the foreign key is the last guard.
- SCR-08: table, Add / Rename dialog (red border, `aria-describedby`, focus to the first invalid field, input kept), Delete dialog (reason with the count, or confirmation). `components/DialogActions.tsx` shared with SCR-09.

**Evidence**
| Check | Result |
|---|---|
| `npm run check` | tsc + ESLint clean; Vitest **143 passed** (new `categories.test.ts`, 18): FR-020 AC1–AC6 incl. أ/ا, `gARdens`, 50/51, spaces-only; trimming; parallel add → 201 + 409; FR-022 AC1–AC4 (assets keep the link, case-only rename, other category's name, 51 chars keeps old names), STALE / 404 / 400; FR-023 AC1 (active, archived-only) and AC2; FK race; read for any user, change Admin only. Guard matrix covers the 4 routes. |
| `npm run test:e2e` | **37 passed**, 3 runs in a row. New `categories.spec.ts` (7): access; active count (archived not counted); add with spaces, أ/ا; empty / 51 / 50; duplicate AR and EN with input kept; rename; delete refused with the count, unused deleted; English texts. |

**Deviations and choices**
- FR-024 (demo categories) is the seed from T-02 (verified there); here the list shows seeded categories like any other.
- Categories are listed by English name, case-insensitive; the order is not specified in the spec.
- T-11's E2E 'assets show the new name' is covered at the data level (assets reference the id); the visible check on the asset screens comes with T-15 / T-22.

## T-13…T-20, T-22…T-27 — Assets, map, list, search, filters, dashboard, dates (2026-12-14)

**Built** (M3 without the image, M4, M5, T-27; committed in two slices: server, then screens)
- Server (`domain/assets.ts`, `nearby.ts`, `dashboard.ts`; `routes/assets.ts`, `misc.ts`):
  - `GET /api/assets?q&cat&st&from&to&page` → `{rows, total, points[id,lng,lat,status], byStatus, page, pageSize}`; one `WHERE` built from the shared `ACTIVE` condition; the search folds the term and uses `LIKE` on `SearchKey` (`%` and `_` literal); `byStatus` ignores the status filter so the tiles can toggle it; a bad date, status or a `from` after `to` → 400.
  - `GET /assets/:id` (archived → 404), `POST /assets` (number from the counter inside the transaction, Riyadh date, `SearchKey`, `createRequestId` makes a re-submit return the first asset), `PATCH` (version-checked, number and date not in the request), `POST /:id/archive`, `POST /assets/nearby-check` (box then haversine ≤ 10.0 m, rounded to 0.1 m, excludes itself).
  - KSA check on the 7-decimal rounded point, `OUTSIDE_KSA` on `location`; the border (3 MB) is loaded once at start-up. `GET /api/config` (basemaps; satellite only with `ESRI_API_KEY`), `GET /api/dashboard`.
- Client: `query/assetQuery.ts` + `useAssetQuery` (the address is the only state; one request feeds the list, the map and the tiles; the latest request wins), `map/MapView` (MapLibre, clusters with per-status counts in the accessible label, status pins by shape, basemap gallery with "no basemap" fallback and retry, free-area padding), `Picker` (click, drag, or crosshair + "Set location here" for keyboard), screens `AssetMap`, `AssetList`, `AssetDetails`, `AssetForm` (create / edit, nearby dialog), `Dashboard`, `DateField` + `dates.ts`.

**Evidence**
| Check | Result |
|---|---|
| `npm run check` | tsc + ESLint clean; Vitest **268 passed**. New: `assets.test.ts` (30: create / validation / Riyadh 23:59 and 00:01 / 20 parallel creates → 20 numbers / same `createRequestId` → one asset / edit / stale / archive / nearby 9.9 and 10.1 m N, E, SW / search folding / filters / paging), `nearby.test.ts` (72 shared vectors: 9.9 / 10.0 / 10.1 m × 8 directions × 3 latitudes), `dashboard.test.ts`, `assetQuery.test.ts`, `dates.test.ts`, `basemaps.test.ts`; guard matrix has all new routes. |
| `npm run test:e2e` | **60 passed**, run 4 times (one timing flake in an older test under 8 workers → workers set to 4; then green twice more). New `assets.spec.ts` (23): every active asset on the map (pins + cluster sums = API total), legend, cluster label with status counts, Admin / Viewer card actions, empty state, no satellite without a key, layers; Arabic folding and diacritics in the UI, list count = map points = tile total for 5 filter combinations, map↔list keep the query and back works, 50 per page with the page in the address, date range (inclusive, bad range not applied, typed mask, invalid text), dates match `DD/MM/YYYY` in AR and EN, details and not-available, show on map, keyboard-only registration, required fields with focus, outside KSA refused with input kept, nearby dialog (cancel keeps input, save anyway), no check on an unrelated edit, archive, dashboard numbers. |
| Defect found by E2E | MapLibre's stylesheet (loaded after ours) set `position: relative` on the map, which collapsed it to height 0 and hid the pins under the panels. Fixed with a more specific selector. |

**Deviations and choices**
- **Create and edit send JSON, not multipart:** the image (T-21) needs `@fastify/multipart` and an image library (not approved). The routes keep the same fields; T-21 adds the image part. **T-21 is not started.**
- **No browser-side border check (turf):** the server is the authority and answers `OUTSIDE_KSA`, shown next to the map. This avoids shipping a polygon to the browser; the instant message is the server's answer on save.
- `NEARBY` is checked by the form before saving (create, or an edit that changes location or category); FR-035 AC5 is covered.
- The status tiles' counts ignore the status filter, so a tile can be toggled off (P-10).
- The E2E tests choose "No basemap" so they do not depend on the tile provider; the real streets basemap loads from OpenFreeMap in the running app.
- T-28 (states), T-37 (StaleDialog) and the cross-cutting tasks T-29…T-35 follow.

## T-27…T-37, T-39 (code), T-36 — Cross-cutting, measure, ship (2026-12-14)

**Built**
- T-28 states: `FormError` (live region + trace id of the failed request), load errors with Try again on every list screen, offline banner (also on sign-in). T-37 `StaleDialog` on the asset form: message, input kept, "View latest" side by side, "Retry with my input", saving disabled when the asset was archived meanwhile.
- T-31 logs: concurrency refusals logged (event 2001); `logs.test.ts` checks the security and user-change events and that no password, cookie, session id or hash is in a line. T-32: one security-header set on every answer (CSP with the map hosts, nosniff, no-referrer, frame-ancestors none), JSON-only change requests, no test routes in the delivery build; `npm audit --omit=dev` = 0.
- T-33: `ERROR_TEXT` + a test that AR and EN have the same keys, no empty text, the same placeholders, and a text for every API error code. T-30: axe on every screen and open dialog (0 serious / critical) and keyboard paths. T-34: `tests/perf/run.mjs`; reports in `docs/05-testing/performance-10000.md` and `-50000.md`. T-35: `scripts/package.cjs` + `docs/06-release/run-guide.md`; `setup-admin <username>` added (ADR-0014). T-36: "My location" on the picker. T-39: satellite only with `ESRI_API_KEY`, Esri attribution, fallback to streets when the provider refuses.

**Evidence**
| Check | Result |
|---|---|
| `npm run check` | tsc + ESLint clean; Vitest **283 passed** |
| Chromium E2E | **86 passed** |
| T-29 browser matrix (`npm run test:e2e:matrix`: Chromium, Firefox, WebKit, Chrome, Edge, phone viewport on the responsive checks) | **348 of 350 passed**; the 2 failures were a timing race in a dashboard test that compared two reads while other tests add assets (made self-consistent) and a WebKit offline-banner wait under load (timeout 15 s); each passes alone. Real defects found and fixed by the matrix: `<main>` was a scrollable region with no keyboard access (axe, WebKit) → `tabIndex=0`; a category test used a name too easy to collide across projects |
| Performance (median of 5, 10 Mbit/s, 50 ms, 1440 × 900) | 10,000 assets: page load **2.16 s** (limit 3), search **0.42 s** and filter **0.16 s** (limit 2), list 1.09 s. 50,000 assets (documented): page load 3.9 s, search 1.17 s |
| Package | `release/geoassets-0.1.0.zip` (28 MB): unzipped to a clean folder, `migrate`, `setup-admin`, start, SPA 200, test route 404, CSP present, sign-in 200 |

**Deviations and choices**
- Safari is checked with WebKit (DEC-51); no real device here. Chrome and Edge ran as installed channels.
- The map's Arabic place-name labels show unjoined letters (the RTL text plugin for the map library is not installed: a new dependency, ask first). Our own texts are not affected. Stated in the run guide.
- `tar.exe` crashed on the package folder, so Windows packaging uses `Compress-Archive`.
- **Open: T-21 (asset image)** needs `@fastify/multipart` and an image library (candidate `sharp`): not installed. **T-39** waits for the real key from the BO's Esri account. The `node:sqlite` / Node runtime choice for delivery (24 or 26 LTS) is still open.

## T-21 — Asset image: add, replace, remove, hidden data removed (2026-12-15)
FR-015 AC1–AC4, BR-10, ADR-0009, P-07, P-04, P-08. Approved by the user on 2026-12-15: `sharp` 0.35.6 (Apache-2.0, libvips LGPL-3.0 prebuilt) and `@fastify/multipart` 10.1.10 (MIT); `npm audit`: 0 vulnerabilities.

**What was built**
- `src/server/images/images.ts`: signature check (JPEG `FF D8 FF`, PNG 8 bytes), decode with a 50 MP guard, `rotate()` (auto-orient), re-encode (JPEG 90, PNG lossless; output carries no metadata), write to `<name>.tmp` then rename, random 128-bit name, the sweeper.
- `POST /api/assets` and `PATCH /api/assets/:id` accept JSON as before, or multipart (`data` JSON + optional `image` file or `removeImage=true`). Order: process the image, then the database transaction (version check), then delete the old file. Any failure deletes the new file; a repeated `createRequestId` deletes the second upload.
- `GET /api/images/:file`: signed-in users, name must match `^[0-9a-f]{32}\.(jpg|png)$` (no path can leave the folder), `Cache-Control: private`; a missing file → 404 and log event 2002.
- CSRF (ADR-0007): multipart is allowed only on POST `/api/assets` and PATCH `/api/assets/:id`, and needs an `Origin` header equal to the `Host` (403 otherwise). Everything else must still be JSON.
- Sweeper at start-up and every 24 h: unreferenced files older than 1 h (and old `.tmp` files) are removed; event 1005.
- Client: image field in the form (choose / replace / remove with undo, preview, hint, errors with focus), `AssetImage` shows "Image unavailable" when a file cannot be loaded; `api.ts` sends `FormData` without a JSON header. Texts in both languages; `IMAGE_TOO_LARGE` and `IMAGE_TYPE` in `ERROR_TEXT`.

**Evidence**
| Check | Result |
|---|---|
| `tests/server/api/images.test.ts` | 27 passed: PNG add + serve, GPS / device name / orientation (photo with orientation 6 stored upright 20×40, no EXIF, `SecretPhone` absent), PNG colours unchanged, text renamed `.jpg` → 415, broken JPEG and GIF → 415, real PNG named `.jpg` accepted as PNG, 5,242,881 bytes → 413 and exactly 5,242,880 passes the size check, 8000×6400 → 415, replace deletes the old file, refused replacement keeps image and data, stale version → 409 and the new file deleted, two parallel replacements → one 200 and one 409 with no orphan, repeated create id keeps one file, no cookie → 401, name tricks → 404, missing file → 404 + log, Viewer 403, no / foreign Origin 403, multipart on another address 415, sweeper |
| `npm run check` | tsc and ESLint clean; Vitest 313 passed (23 files) |
| `tests/e2e/images.spec.ts` | 8 passed on Chromium: AC1 add, AC2 renamed text file and `.txt`, AC3 over 5 MB, AC4 replace / refused replacement / remove, hidden data, image unavailable, session needed |
| Full Chromium E2E | 93 passed, 3 failed; fixed: (1) `/assets/:id/edit` scrolled sideways (the visually hidden file input was positioned against the page) → `position: relative` on its row; (2) the global marker-count test raced with other workers → compares at the same moment with retry. The three re-ran green (14 passed) |
| Firefox, WebKit, phone (images, a11y, responsive) | 49 passed, 1 failed on load (axe dialogs test, Firefox, 30 s); passed alone in 11.9 s; marked `test.slow()` |
| Package | `release/geoassets-0.1.0.zip` built; in the staging folder `sharp` loads, `migrate` runs, the server starts, `/api/health` 200, `images/` is created |

**Deviations and choices**
- ADR-0009 says "stream to a temporary file". The upload is read into memory (at most 5 MB + 1 byte, the multipart limit with `throwFileSizeLimit: false` marks it truncated) and the only file written is the processed one (temp + rename). Same outcome, less code; memory per upload is bounded by the limit.
- `removeImage` is a form field next to `data`, as the tech spec §4 lists it. If a file and `removeImage` arrive together, the file wins.
- The client checks the size and the extension / type before sending (fast message); the server decides by the bytes. A text file named `.jpg` passes the client check and is refused by the server (tested in E2E).
- Test images are generated with `sharp` inside the tests, so there is no binary fixture folder.
- `sharp` makes the package platform-specific (prebuilt binary per OS and CPU). The run guide says to build the package on the target platform, or with `npm ci --os --cpu`. This is new, and was not true while the delivery had no native part.
- The JPEG's ICC profile is dropped with the other metadata (`Strip`, as ADR-0009 says); wide-gamut photos may look slightly different. Not a business rule; noted for QA.

## Tooling fix — measure-session script renamed to `.cjs` (2026-12-14)
- `package.json` has `"type": "module"` since T-01 (Node). The CommonJS script `scripts/measure-session.js` then failed with "require is not defined".
- It is renamed to `scripts/measure-session.cjs`; the content is unchanged. References in CLAUDE.md, methodology, tech spec, tasks, readiness report, the tech-planner skill and the hand-off now use the new name. This is a path change only; no rule or number changed.
- Evidence: `node scripts/measure-session.cjs <transcript>` prints the per-message table and totals.

## T-01 (.NET, superseded by CR-03) — Runnable project skeleton (2026-12-14)

**Built**
- `GeoAssets.slnx`, `Directory.Build.props` (nullable, warnings as errors, NuGet lock files).
- `src/GeoAssets.Api` (assembly `GeoAssets`): minimal API, `GET /api/health`, Serilog JSON files in `LOG_DIR`
  (daily, 30 kept, ADR-0011), one `IExceptionHandler` → ProblemDetails with `code` + `traceId`, no stack (P-08);
  unknown `/api/*` → 404 ProblemDetails, other paths → SPA `index.html`.
- `shared/rules.json` (P-14) with the approved limits; read by `Domain/Rules.cs` (unknown keys refused) and `src/client/rules.ts`.
- Test-only routes under `/api/_test` (P-13): compiled only in Debug (`TEST_ENDPOINTS`) and mapped only in the
  `Testing` environment.
- `src/client`: React 19 + Vite 8, builds into `wwwroot`, dev proxy `/api` → `:5072`.
- Tests: xUnit + `WebApplicationFactory` (`ApiFactory`), Vitest, Playwright (Chromium; full matrix in T-29).

**Evidence**
| Check | Result |
|---|---|
| `dotnet test` | 5 passed (health 200; forced exception → 500 `SERVER_ERROR` + `traceId`, no stack in body, stack + same traceId in log; unknown API route → 404 problem; rules parity ×2) |
| `npm run check` | tsc + ESLint clean; Vitest 2 passed (rules parity, username pattern) |
| `npm run test:e2e` | 2 passed (SPA served by the ASP.NET process with `/api/health` 200; deep link falls back to SPA) |
| `dotnet build -c Release` · `dotnet format --verify-no-changes` | succeeded · no changes |

**Deviations and choices (no new dependency outside the ADRs)**
- **LocalDB database per test class** moves to T-02: there is no DbContext or migration to create it from yet.
  `ApiFactory` is the fixture it will extend.
- **Package versions.** `Serilog.AspNetCore` 10.0.0 / `Serilog.Sinks.File` 7.0.0, not the latest 11.x / 8.x: 11.x
  pulls `System.Text.Json` 11.0.0, which NuGet flags with two **high** advisories (GHSA-jhxf-6qff-p2jg,
  GHSA-mr7c-36pq-2g89); the 10.x line matches .NET 10 and restores clean.
- **TypeScript 6.0.3**, not 7.0: `typescript-eslint` 8.75 supports `<6.1`. ESLint needs `typescript-eslint`,
  `eslint-plugin-react-hooks` and `globals` to lint TS/React (all MIT); they are part of the ESLint tooling in ADR-0013.
- Template package `coverlet.collector` removed (not in ADR-0013; coverage is not a gate).
- Playwright's own Chromium build (v1259) downloaded with `npx playwright install chromium` (ADR-0013 tooling).

## T-02 (.NET, superseded by CR-03) — Database, migrations, seed and test builders (2026-12-14)

**Built**
- `Data/`: entities and `GeoAssetsDb` exactly as tech spec §3 — `…Key` unique indexes, `NameAr` binary collation,
  CHECKs on `Role` and `Status`, FKs with NO ACTION, `AssetNumberSeq`, `Version` concurrency tokens,
  `decimal(10,7)` coordinates, the 4 asset indexes, filtered unique `CreateRequestId`, compatibility level 150.
  Migration `Initial`. `AssetNumbers.NextAsync` is the one access to the sequence.
- `GeoAssets migrate` and `GeoAssets seed [--assets N] [--users N]` (`Cli/`); `MigrationGuard` refuses to start the
  web app while migrations are pending and logs why (ADR-0014).
- Seed: the 3 FR-024 categories (AR names as in the approved prototype), demo `admin` / `viewer` with generated
  passwords printed once to the console (never logged), N active + N/20 archived assets near 16 KSA cities, each
  point checked against the border; numbers reserved in one `sp_sequence_get_range` call.
- Domain pieces the seed needs, each with tests: `SearchFold` (ADR-0012), `AssetNumberFormat` (ADR-0008),
  `RiyadhDate` (P-11), `KsaBorder` (ADR-0006), `Passwords` (ADR-0007: PBKDF2-HMAC-SHA512, 220,000 iterations).
- Shared vectors (P-14): `shared/fold-cases.json`, `shared/ksa-points.json`. Border file `data/ksa-adm0.geojson`
  (geoBoundaries, ODbL; source and hash in `data/README.md`).
- Tests: `ApiFactory` now creates `GeoAssets_Test_{guid}` from the migrations per test class and drops it;
  builders `Given.Admin/Viewer/Category/Asset` (P-13) over `Testing/TestData`, which also backs the test-only
  seeding routes `POST /api/_test/{users,categories,assets}` for E2E. E2E uses its own `GeoAssets_E2E` database.

**Evidence**
| Check | Result |
|---|---|
| `dotnet test` | 48 passed, 3 runs in a row (constraints: username any-case 2601, `NameAr` exact 2601 with أ ≠ ا, `NameEnKey` 2601, missing category 547, category in use 547, status CHECK 547, role CHECK 547; migrate twice = no change; refuse start with pending migrations; sequence format + 8 parallel creates distinct; seed: 3 categories AR+EN once, demo users once, assets inside KSA with correct `SearchKey`; fold 13 vectors; KSA 11 points; number format; Riyadh date 23:59 / 00:01; hash format) |
| `GeoAssets migrate` ×2 on dev LocalDB | "Applied 1 migration(s): …_Initial", then "No pending migrations; the database is up to date." |
| `GeoAssets seed --assets 10000 --users 48` | **10,000 active + 500 archived in 6.3 s** (7.9 s process); numbers `A-000001…A-010500`; 50 accounts; Arabic names stored correctly (sqlcmd) |
| `npm run check` · `npm run test:e2e` | green · 2 passed (server migrates its own E2E database first) |
| `dotnet build -c Release` | succeeded; `GeoAssets.dll` (Release) has 0 occurrences of the test routes / `TestData` (Debug: present) |
| Leftover test databases | none (`sys.databases` has no `GeoAssets_Test_%` after the runs) |

**Deviations and choices**
- **Work pulled forward from later tasks, because the seed needs it:** the fold (T-23 adds the TypeScript copy and
  the search), the KSA check (T-17 wires it into the API validation and adds the UI check) and the password hasher
  (T-04 uses it for sign-in). Each is in `Domain/` or `Auth/` with its tests now; later tasks reuse it.
- **Border as published:** the polygon follows the coastline; territorial waters are not included (ADR-0006 asked
  to confirm this). All ADR-0006 points pass with a land point on the Jeddah corniche; a point 200 m offshore is
  outside. A pier or offshore asset would be refused. Stated in `data/README.md`; goes into the run guide (T-35).
  If the BO needs offshore assets, that is a new question, not something to decide here.
- **Seed options:** `--users N` added next to `--assets N` so the §8 runs (50 / 250 accounts) can be seeded; the
  default of 200 assets is an engineering choice for a quick demo, not a business number. Volume accounts share
  one random password hash that is never printed (they exist only for counts).
- `Microsoft.EntityFrameworkCore.Design` (MIT, build-time only, `PrivateAssets=all`) and the local `dotnet-ef` tool
  are needed to create migrations; `Microsoft.Extensions.Identity.Core` comes with the ASP.NET Core framework, no
  package. `Microsoft.Extensions.TimeProvider.Testing` 10.11.1 added to tests (P-11).
- **Defects found by the tests and fixed before commit:** EF wraps raw SQL in a sub-query, which SQL Server refuses
  for `NEXT VALUE FOR` → plain ADO command; Serilog's `AddSerilog` replaced the global logger, so parallel test
  hosts wrote into each other's log files → `preserveStaticLogger: true`.
- Tests are Debug-only (they use the builders); the solution skips the test project in Release builds.
- The demo passwords of the dev database were kept out of the session transcript on purpose. To get new ones, drop
  the dev database (`GeoAssets`) and run `migrate` + `seed` again in your own terminal.
