# GeoAssets — Technical Specification (Engineering Planning)

| | |
|---|---|
| Version | 0.3: CR-03 (DEC-59), back end Node.js + SQLite. v0.2 was approved at G3 (DEC-53) |
| Date | 2026-12-14 |
| Inputs | approved-business-spec v1.3 (DEC-48…51) · design v1.0.1 (G2) · DEC-01…DEC-52 · G3 review 1 (`../01-business/bo-answers/2026-12-14-g3-review-1.md`) |
| Decisions | ADR-0001…0019 (`docs/adr/`) · Tasks: `tasks.md` v0.2 · Design check: `../02-design/design-verification.md` |
| Skill | `tech-planner` (v2: task-level engineering checklist) |

**What changed in v0.3 (CR-03, DEC-59, 2026-12-14):**
- The back end is **Node.js + Fastify + TypeScript** and the database is **SQLite** (`node:sqlite`), by ADR-0019, which supersedes ADR-0016 and ADR-0017.
- The patterns P-01…P-14 keep their rules, guarantees and tests. Only the tool that implements them changes. **Where a section below still names a .NET or SQL Server element (EF Core, `DbUpdateConcurrencyException`, `UPDLOCK`, `SEQUENCE`, `TimeProvider`, Serilog, xUnit, `WebApplicationFactory`, LocalDB, `dotnet …`), the ADR-0019 table gives the Node / SQLite equivalent, and that equivalent is what is built.** §2, §9, §10 and §12 are updated below.
- Shared rules (P-14): one language, so the fold and the rule checks are written once in `src/common/`.

**What changed from v0.1 (G3 review 1, DEC-52):**
- **Stack:** the company stack, ASP.NET Core + SQL Server + React (ADR-0016, ADR-0017).
- **Esri:** keyless use is not permitted. The keyed free tier goes to the BO (ADR-0005).
- **Nearby check:** the box is corrected (ADR-0018).
- **Images:** removal of hidden data, and consistency between the file and the database (ADR-0009).
- **New §4a:** shared implementation patterns P-01…P-14. Every task in `tasks.md` says *how* it is built by pointing to them.

## 1. Objective
Build the approved GeoAssets scope as a web application that runs, can be tested and can be handed over (NFR-011):
- F-01…F-07: 36 MUST FRs + 1 COULD;
- 19 BRs and 15 NFRs, where NFR-012 is now Core (DEC-48).

No paid service is used unless the BO approves it (NFR-010).

**Out of scope:** Future Enhancements CR-01 and CR-02 (DEC-44/45), and every other FE in the spec.

## 2. Architecture (as decided in the ADRs)
```
Browser: React SPA + MapLibre ──HTTPS/JSON──► Node.js + Fastify (one process) ──node:sqlite──► SQLite file
      │ basemap tiles                          │ static SPA files (dist/client)             (DATA_DIR/geoassets.db)
      ▼                                        │ KSA border polygon (in memory)
OpenFreeMap (streets, dark) ·                  │ DATA_DIR/images/ (asset photos)
Esri World Imagery (only with the approved     │ LOG_DIR/ (pino JSON)
key, ADR-0005)
```
| Component | Responsibility | ADR |
|---|---|---|
| SPA (`src/client`) | Screens SCR-01…09; design-system CSS; AR/EN; map; forms; repeats rule checks for instant messages (P-02) | 0002, 0015 |
| API (`src/GeoAssets.Api`) | Sessions; current-user check on every request (BR-02); every business rule; transactions; images; logs | 0016, 0007, 0011 |
| Shared rule data (`shared/`) | `rules.json` (limits, patterns) and test vectors (`fold-cases.json`, `ksa-points.json`, `nearby-cases.json`), read by both C# and TypeScript (P-14) | 0012, 0018 |
| Database | SQLite (`node:sqlite`); numbered SQL migrations | 0019 |
| Map | MapLibre GL JS; streets and dark streets (OpenFreeMap); satellite only through the approved Esri key; "no basemap" fallback | 0005 |
| Border check | geoBoundaries SAU ADM0. turf on the server and in the UI (same code) | 0006, 0019 |
| Nearby check | Box computed from latitude and distance, then haversine | 0018 |

**Scalability (NFR-015):** the same design serves 250 accounts and 50,000 assets. Only the row counts grow; the process and the queries stay the same. Measured in T-34. No component exists only for scale.

## 3. Data model (SQL Server)
| Table | Columns | Rules / constraints |
|---|---|---|
| `Users` | Id int identity · Username nvarchar(60) · **UsernameKey** nvarchar(60) unique (upper-invariant) · FullName nvarchar(200) · Role varchar(6) CHECK IN ('ADMIN','VIEWER') · Active bit · PasswordHash varchar(200) · CreatedAt, UpdatedAt datetime2 · **Version** int | BR-03…05, BR-17, BR-19; never deleted (BR-04) |
| `Sessions` | Id int identity · TokenHash binary(32) unique · UserId FK · CreatedAt · LastSeenAt | Deleted on sign-out, on deactivation (same transaction) and after 8 h idle (ADR-0007) |
| `Categories` | Id · NameAr nvarchar(100) **collation Latin1_General_100_BIN2** unique · NameEn nvarchar(100) · **NameEnKey** unique · CreatedAt, UpdatedAt · **Version** | BR-14, BR-15 |
| `Assets` | Id · **Number** varchar(12) unique · Name nvarchar(200) · CategoryId FK (NO ACTION) · Status varchar(5) CHECK IN ('GOOD','MAINT','OUT') · **Lat, Lng decimal(10,7)** · Notes nvarchar(2000) null · ImageFile varchar(64) null · ImageType varchar(4) null · ImageBytes int null · RegisteredOn date · Archived bit · **SearchKey** nvarchar(400) · CreateRequestId uniqueidentifier null unique (P-09) · CreatedAt, UpdatedAt · **Version** | BR-06…13, BR-16, BR-17 |
| `SEQUENCE AssetNumberSeq` | bigint, START 1, INCREMENT 1, NO CYCLE | BR-06 (ADR-0008, P-06) |

**Column sizes.**
- nvarchar sizes are **twice** the business limit. A character outside the Basic Multilingual Plane takes two UTF-16 units.
- The business limit is enforced in code, counted in **Unicode code points as typed**. An Arabic diacritic counts as one character, and the UI counter counts the same way (design-verification Q-b).

**Stored text.** Names are stored trimmed (DEC-49, P-02) and are otherwise exactly as typed (BR-17).

**Indexes:**
- `Assets(Archived, CategoryId, Lat, Lng)`: nearby check (ADR-0018);
- `(Archived, Status)`;
- `(Archived, RegisteredOn)`;
- `Number` (unique).

## 4. Interfaces (JSON API under `/api`; every route except sign-in and `config` needs a session)
| Method + path | Who | FRs |
|---|---|---|
| `POST /session` · `DELETE /session` · `GET /me` · `GET /config` (basemap list + key if approved) | anyone · signed-in · signed-in · anyone | FR-001 |
| `GET /users` · `POST /users` · `PATCH /users/{id}` · `POST /users/{id}/password` · `POST /users/{id}/active` | Admin | FR-004…007 (no DELETE route, FR-009) |
| `GET /categories` · `POST /categories` · `PATCH /categories/{id}` · `DELETE /categories/{id}` | read: all · change: Admin | FR-020…024 |
| `GET /assets?q&cat&st&from&to&page` → `{rows, total, points, byStatus}` | all | FR-016, FR-031, FR-034 |
| `GET /assets/{id}` · `POST /assets` (multipart: `data` JSON + optional `image`) · `PATCH /assets/{id}` (multipart: `data` incl. `version` + optional `image` / `removeImage`) · `POST /assets/{id}/archive` (`{version}`) | read: all · change: Admin | FR-010…018, FR-030, FR-036 |
| `POST /assets/nearby-check` (`{lat, lng, categoryId, excludeId?}`) | Admin | FR-035 |
| `GET /images/{file}` | signed-in | FR-015 |
| `GET /dashboard` | all | FR-040…042 |

**Request and response rules:**
- Every response that returns a record includes its `version`. Every change request sends it back (P-04).
- The API **ignores** fields a client must not set: `number`, `registeredOn`, `archived`. The request types simply do not contain them.
- Errors follow P-08.

## 4a. Implementation patterns (shared engineering specification)
Each task in `tasks.md` names the patterns it uses, so nothing here is repeated per task. These patterns are design; no code is written before G3.

### P-01 Endpoint shape
- **Route groups:** minimal APIs, one group per feature (`/api/users`, …).
- **Authorization policy on the group:** `AnyUser` or `Admin` (P-01a below).
- **Order inside each endpoint:**
  1. bind the request type;
  2. normalise and validate it (P-02);
  3. call **one** service method that holds the rule and the transaction (P-03);
  4. map the result or the error (P-08).
- **Thin handlers:** handlers hold no business rules. Rules live in `Domain/` services, which are unit-tested without HTTP.
- **P-01a, current user.** The `SessionAuthenticationHandler` (ADR-0007) runs on every request:
  1. Read the `ga_sid` cookie and compute SHA-256 of it.
  2. Load the session **and the current user row** with one query.
  3. Refuse with 401 if the user is inactive or the session has been idle for more than 8 h. An inactive user's sessions are deleted.
  4. Otherwise build the principal from the **current** role. That is how BR-02 holds.
  - Changes the user's own UI can never trigger are still checked on the server (FR-003 AC4).

### P-02 Normalise, then validate (DEC-49, BR-17, BR-19)
The order is fixed, and the same in C# and TypeScript:
1. **Trim names.** Remove whitespace (`char.IsWhiteSpace`) from the start and end of: username, full name, asset name, category Arabic name and category English name.
   - Inner spaces are kept.
   - **Never trimmed:** passwords and notes.
2. **Required.** Empty after trimming → `REQUIRED` (BR-19).
3. **Length** in code points → `TOO_SHORT` / `TOO_LONG` with `{min, max}`.
4. **Format** (username pattern, status value, coordinates) → `FORMAT` / `INVALID_STATUS` / `OUTSIDE_KSA`.
5. **Uniqueness** in the service (P-03). The database index is the last guard.

**How errors are returned:**
- All field errors come back together in one `400 VALIDATION` response.
- The UI shows each one next to its field and puts focus on the first one (D-09).

**Where the limits live:**
- Limits and patterns live only in `shared/rules.json`.
- C# loads that file at start-up; Vite imports it at build time. A unit test on each side checks that both read the same values.

### P-03 Transactions and data consistency
- **Context:** one `DbContext` per request.
- **Reads:** `AsNoTracking`.
- **Writes:** each change use case is **one** unit: one `SaveChanges`, which is its own transaction. An explicit transaction is opened only when the use case reads, then writes several rows; the isolation level is stated in the table below.
- **No partial writes:** either everything in a use case is saved, or nothing is.

**Races are left to database constraints** and mapped to clear errors (P-08):

| Race | Guard | Result |
|---|---|---|
| Two creates with the same username / category name | Unique index (SQL error 2601/2627) | 409 `DUPLICATE` on that field |
| Delete a category while another Admin saves an asset in it | FK `NO ACTION` (SQL error 547) on either side | Delete → 409 `CATEGORY_IN_USE`; asset save → 409 `CATEGORY_GONE` |
| Two edits of the same record | Version check (P-04) | 409 `STALE` |
| Two Admins removing the last other Admin | Locked count (P-05) | 409 `LAST_ADMIN` |
| Two creates at the same moment | Sequence (P-06) | Different numbers |

**Use cases with an explicit transaction:**

| Use case | Isolation | What it holds |
|---|---|---|
| Deactivate user / change role | Serializable + lock hint | P-05 check, update, and **delete that user's sessions**, together |
| Create asset | Read Committed | Sequence value + insert (P-06) |
| Asset edit with an image | Read Committed | Version-checked update. The file steps are around it (P-07) |

### P-04 Optimistic concurrency (DEC-48, NFR-012, ADR-0010)
**Server:**
- `Version` is an EF Core concurrency token.
- An update or archive runs as one statement: `… SET …, Version = Version + 1 WHERE Id = @id AND Version = @v`. The check and the write are **atomic**.
- 0 rows → `DbUpdateConcurrencyException` → `409 STALE`, with:
  - `current`: the latest record, with its version;
  - `archived: true` if another Admin deleted it in the meantime.
- The 409 carries the "changed by another user" message.
- These changes all carry `version`:
  - asset edit (including image replace or remove);
  - asset archive;
  - category rename;
  - user edit;
  - user activate / deactivate;
  - password reset.
- A missing `version` → `400 VALIDATION`.

**UI:**
- The form **keeps the user's input**.
- It shows the message with two actions:
  - **"View latest"** shows the latest saved values next to the user's values for the fields that differ.
  - **"Retry"** re-sends the user's input with the new version, after the user has seen the latest values (NFR-012 AC2).
- If the record was archived, the message says so and saving is disabled.

**Tests (T-37), for asset, category and user:** two sessions on the same record, for these pairs:
- edit vs edit;
- edit vs archive;
- image replace vs edit;
- category rename vs rename;
- user edit vs deactivate.

Exactly one wins; the other gets 409. The winner's data is intact, and the loser's input is still in the form (E2E for the asset form).

### P-05 At least one active Admin (BR-03)
**Self-actions (deactivate, change role, reset own password):**
- They are refused first, with `409 SELF_ACTION`.
- The UI hides them. The API still refuses them.

**Deactivating an Admin or changing an Admin's role to Viewer.** Inside a Serializable transaction:
1. `SELECT COUNT(*) FROM Users WITH (UPDLOCK, HOLDLOCK) WHERE Role='ADMIN' AND Active=1`. This is the one raw SQL statement, in one repository method.
   - The locks make a second, parallel request wait until the first commits. It then sees the new count.
2. If the change would leave 0 active Admins → `409 LAST_ADMIN`.
3. Otherwise:
   - update the user with the version check (P-04);
   - delete the target's sessions when they are deactivated;
   - commit.
4. A deadlock (SQL error 1205) → retry the whole transaction once. If it happens again → 500 with traceId, and it is logged.

**Test (T-08):**
- Setup: two active Admins A and B. A deactivates B while B deactivates A, as parallel requests (`Task.WhenAll`).
- Expected: exactly one succeeds, the other gets `LAST_ADMIN` or `401`, and **at least one active Admin remains**.
- The same test runs for role changes.

### P-06 Register an asset and generate its number (BR-06, FR-017, ADR-0008)
1. Validate everything first (P-02):
   - the category exists;
   - the point is inside KSA (ADR-0006).
   - The nearby warning was already handled by the UI through `nearby-check` before saving. It is a warning, not a block (BR-13).
2. Process the image if one was sent (P-07, steps 1–5).
3. Transaction:
   - `SELECT NEXT VALUE FOR AssetNumberSeq`;
   - format the number in C# as `A-` + at least 6 digits;
   - `RegisteredOn` = the Riyadh date from `TimeProvider` (P-11);
   - `SearchKey` = fold(number + name) (ADR-0012);
   - insert;
   - commit.
4. On a database failure, delete the new image file. A number already taken leaves a harmless gap (ADR-0008).
5. Duplicates:
   - Two parallel creates get different numbers; the unique index is the last guard.
   - A repeated `CreateRequestId` (P-09) returns the existing asset instead of creating a second one.

### P-07 Image file and database consistency (BR-10, DEC-50, ADR-0009)
**Steps:**
1. Stream the upload to a temporary file, with the size limit.
2. Check the file signature.
3. Decode it, then `AutoOrient` and `Strip` (hidden data removed).
4. Re-encode it.
5. Write it to a temporary name and rename it (atomic), **before** the database transaction.
6. Then the version-checked database update (P-04).
7. After commit, delete the old file.

**On failure:**
- Any database failure deletes the **new** file, and the old image stays (FR-015 AC4).
- A failed delete of the old file leaves an orphan. The **sweeper** removes it: it runs at start-up and once a day, for files with no row that are older than 1 h.
- A missing file → 404 from `GET /images`, it is logged, and the UI shows "image unavailable".

### P-08 Error model (all endpoints)
**Format.** RFC 9457 `ProblemDetails`, extended with:
- `code`;
- `errors[] {field, code, params}`;
- `current` (only for STALE);
- `traceId`.

**One handler.** A global `IExceptionHandler` maps:
- `DomainException(code)`;
- `DbUpdateConcurrencyException` → STALE;
- SQL errors 2601/2627 → DUPLICATE;
- SQL error 547 → IN_USE / GONE;
- anything else → `500 SERVER_ERROR`, with the stack logged and only the `traceId` returned.

| Status | Codes |
|---|---|
| 400 | `VALIDATION` (+ field codes `REQUIRED`, `TOO_SHORT`, `TOO_LONG`, `FORMAT`, `INVALID_STATUS`, `OUTSIDE_KSA`, `DATE_RANGE`, `PASSWORD_POLICY`) |
| 401 | `SIGNIN_FAILED` (also when throttled: same message, FR-001 AC4) · `SESSION_ENDED` |
| 403 | `FORBIDDEN` |
| 404 | `NOT_FOUND` (archived assets too, BR-12) |
| 409 | `STALE` · `DUPLICATE` · `LAST_ADMIN` · `SELF_ACTION` · `CATEGORY_IN_USE` · `CATEGORY_GONE` |
| 413 / 415 | `IMAGE_TOO_LARGE` · `IMAGE_TYPE` · `UNSUPPORTED_MEDIA` (non-JSON change request) |
| 500 | `SERVER_ERROR` + `traceId` |

**UI:**
- The UI turns each `code` into the AR/EN text from the screen spec.
- An unknown code shows the generic error with the `traceId`.

### P-09 API client, offline and retries (FR-060 AC3, D-04, D-07)
**One wrapper, `api.ts`:**
- same-origin cookie;
- JSON;
- `AbortSignal`;
- a 15 s timeout.

**Retries:**
- **GET** is retried once, after 1 s, on a network error.
- A **change** request is **never** retried automatically.
- Asset create sends a client `CreateRequestId` (UUID per form). So a manual re-submit after a lost response cannot create a duplicate (P-06).
- Other creates are protected by unique names.

**Responses:**
- **401** → the sign-in page with the return address and the "session ended" message.
- **403** → the no-permission page.

**Offline:**
- `online` / `offline` events and a failed fetch show the offline banner on every screen, including sign-in.
- Forms are **never cleared on error**. The input stays and the user can retry.

### P-10 Search and filter state, shared by map and list (FR-034, ADR-0012)
**The URL is the only source of truth:**
- The query string holds `q`, `cat`, `st`, `from`, `to`, `page`.
- `parseQuery` / `serializeQuery` are pure functions with unit tests.
- One hook, `useAssetQuery()`, reads the URL and calls `GET /api/assets` **once**. List rows, map points and tile counts all come from that one response, so they always agree.
- Switching between map and list keeps the query string, so the same results show (T-25).
- Back and forward work.

**Timing:**
- Search text is debounced by 300 ms. Filter clicks apply at once.
- Each new request aborts the previous one (`AbortController`). A response is ignored if a newer request has started, so the latest wins.

**Specific rules:**
- Any change to a filter resets `page` to 1.
- A KPI tile toggles `st`.
- An invalid date range (`from` > `to`, or not a valid DD/MM/YYYY) is **not applied** and the URL is not changed. A message is shown next to the field (FR-034 AC6).

### P-11 Time and dates (FR-018, FR-051, ADR-0015)
- **Server:** `TimeProvider` is injected. `RegisteredOn` = the date in "Asia/Riyadh" (UTC+3).
- **Tests:** `FakeTimeProvider` (`Microsoft.Extensions.TimeProvider.Testing`, MIT) sets 23:59 and 00:01 Riyadh time.
- **UI:** shows dates only through `formatDate()` → DD/MM/YYYY.
- **API:** dates in the API are ISO `YYYY-MM-DD`.

### P-12 Logging (NFR-008, ADR-0011)
- Code logs through `ILogger` with fixed event ids per event type (ADR-0011 list). Serilog writes the files.
- A request-logging middleware adds the request id and the user id, never the cookie.
- T-31 checks that no secret appears in the logs.

### P-13 Test pattern (ADR-0013)
**API tests:**
- `WebApplicationFactory` with a real LocalDB database for each test class (`GeoAssets_Test_{guid}`). It is created from the migrations and dropped at the end.
- **Test data comes from builders** (`Given.Admin()`, `Given.Category()`, `Given.Asset(lat, lng, …)`), never through the UI. That is what lets the tests of a feature run without the screens of another feature (tasks.md §Dependencies).

**E2E tests:**
- They seed through a test-only seeding endpoint. It is compiled only in the `Testing` environment and is **absent from the release build** (checked in T-32).

### P-14 Rules and test vectors shared by C# and TypeScript
Files in `shared/`:
- `rules.json`: limits, patterns, the image byte limit;
- `fold-cases.json`: input → folded output;
- `ksa-points.json`: ADR-0006 points with the expected inside/outside result;
- `nearby-cases.json`: ADR-0018 boundaries.

Both test suites read the same files. A change in one language without the other fails a test.

## 5. Security (NFR-003, NFR-004)
- **Authentication:** sessions, PBKDF2-HMAC-SHA512 with 220,000 iterations, password policy (≥ 15 characters, no composition rules, blocklist) and sign-in throttling, as in ADR-0007.
- **Authorization:**
  - Each route group carries the `AnyUser` / `Admin` policy.
  - The permission matrix is an automated test (T-05).
- **Cookie and requests:**
  - the cookie is `HttpOnly; Secure (outside localhost); SameSite=Strict`;
  - change requests must be JSON, or a multipart upload whose `Origin` is checked.
- **Security headers:** CSP listing our origin plus the map sources (OpenFreeMap, and Esri only if approved), `X-Content-Type-Options`, `Referrer-Policy`, `frame-ancestors 'none'`.
- **Images:** signature check, 5,242,880 bytes, decode limit, hidden data removed, served only to signed-in users (ADR-0009).
- **Secrets:**
  - only in environment variables (a git-ignored `.env.local` in dev);
  - nothing in git;
  - no default password. The first Admin comes from `setup-admin` (ADR-0014).
- **Dependencies:** before release, both checks report 0 high or critical issues:
  - `npm audit --omit=dev --audit-level=high`.
- **Release build:** the test-only seeding endpoint is not compiled into it (P-13).

## 6. Logs (NFR-008): ADR-0011, P-12
- Serilog JSON files in `LOG_DIR`, one per day, 30 days kept.
- Technical, security and operational events.
- Never passwords, cookies, session ids or keys.

## 7. Language, RTL and dates (FR-050, FR-051): ADR-0015
- Our own typed dictionaries.
- `lang` / `dir` on `<html>`.
- Logical CSS properties only.
- The map canvas stays LTR; the panels are RTL.
- Dates as in P-11.

## 8. Performance test conditions (DEC-34; NFR-002, NFR-014, NFR-015)
| Item | Condition |
|---|---|
| Data | `GeoAssets seed --assets 10000`: **10,000 active assets** + 500 archived, 3 categories, 50 accounts (initial volume). A second run with **50,000 assets / 250 accounts** (documented only) |
| Server | The published app (`dotnet publish -c Release`) on the test laptop, with LocalDB / SQL Server Express. Its CPU and RAM are recorded in the report |
| Client | Latest stable Chrome (desktop), new profile, empty cache, viewport 1440 × 900 |
| Network | Emulated in Chrome: 10 Mbit/s down, 2 Mbit/s up, 50 ms latency (a typical office or 4G link) |
| Page load (NFR-002) | From the start of navigation until the map shows the assets **and** the KPI tiles show the counts (app marker), after sign-in. Basemap tiles from the external provider are **excluded**, because they are not under our control; they are reported separately |
| Search / filter (NFR-014) | From the input change (search text or filter) until the list, the map and the tiles all show the new results |
| Result | Median of 5 runs per measurement. Pass = median ≤ 3 s (page) and ≤ 2 s (search / filter) at the initial volume |

The script is in `tests/perf/` (T-34). The report is kept as Phase 05 evidence.

## 9. Commands
| Command | What it does |
|---|---|
| `npm ci` | Install exact dependency versions (`package-lock.json`) |
| `npm run dev:server` + `npm run dev` | API with reload (`node --watch`), plus Vite with a proxy for `/api` (development) |
| `npm run check` | TypeScript, ESLint, Vitest: client and server unit + API tests (temporary SQLite files) |
| `npm run test:e2e` | Playwright end-to-end (all browser projects) |
| `npm run build` | Build the SPA and compile the server into `dist/` |
| `npm run cli -- migrate` · `-- seed [--assets N] [--users N]` · `-- setup-admin <user>` | Database migrations · demo data (NFR-009) · first Admin (ADR-0014) |

## 10. Project structure
```
src/server/          main.ts · app.ts · routes/ (auth, users, categories, assets, images, dashboard, config)
                     auth/ (sessions, passwords, throttle) · domain/ (KSA, numbers, Riyadh date) · db/ (connection,
                     migrations/*.sql) · errors/ · logging/ · cli/ (migrate, seed, setup-admin) · testing/ (test-only)
src/common/          rules, search fold, field checks: used by server and client (P-14)
src/client/          screens/ components/ map/ i18n/ styles/ query/ (P-10) api.ts (P-09)
shared/              rules.json · fold-cases.json · ksa-points.json · nearby-cases.json (P-14)
data/                ksa-adm0.geojson (committed) · images/ (git-ignored)
tests/server/        unit/ · api/ (Fastify inject + temporary SQLite, builders P-13)
tests/e2e/ · tests/perf/  Playwright (Node)
scripts/             package.ps1 · measure-session.cjs
```
There is one server, with folders as the layers. The data access is all in `db/` and the repositories, which keeps a future database change contained (ADR-0019).

## 11. Code style
**C#:**
- nullable enabled, warnings as errors, `dotnet format`;
- `record` types for requests and responses;
- small services per feature.

**TypeScript:**
- strict mode and ESLint.

**Both:**
- no business rule exists only in the UI;
- names are in English; user-facing texts live only in the dictionaries;
- commit messages start with `T-xx: …` (methodology §4).

## 12. Testing strategy, done conditions and delivery
| Level | Tool | Covers |
|---|---|---|
| Unit (server) | Vitest | Rules, fold, distance and box (ADR-0018), KSA points, number format, Riyadh date, image signature |
| API | Vitest + Fastify `inject()` + temporary SQLite file | Every "UI or server" AC, the permission matrix, BR checks, **concurrency (P-04, P-05, P-06)**, file ↔ database failures (P-07) |
| Unit (client) | Vitest | Shared vectors, `parseQuery` / `serializeQuery`, the date field |
| End-to-end | Playwright (Chromium, Firefox, WebKit, Chrome, Edge; 390 px and 1440 px) | User flows UF-01…UF-10, screen ACs |
| Accessibility | axe-core + keyboard tests | NFR-013 |
| Performance | §8 script | NFR-002, NFR-014, NFR-015 |

- **Task done:**
  - its AC tests pass;
  - `npm run check` and the E2E tests of the screens it touches are green;
  - commit `T-xx`;
  - the traceability matrix is updated (methodology §3.3).
- **Implementation done (G4):** all core tasks are Done and the full suite is green.
- **Testing (Phase 05):**
  - TC-xxx test cases come from every AC (mandatory) and every BR;
  - bugs are GitHub Issues;
  - Safari follows DEC-51 (ADR-0013).
- **Delivery (Phase 06):**
  - git tag `v1.0.0` (REL-1);
  - the release zip;
  - the run guide, tested on a clean folder;
  - release notes (ADR-0014).

## 13. Boundaries
- **Always:**
  - enforce every rule on the server;
  - use the shared patterns P-01…P-14;
  - keep AR/EN texts in the dictionaries;
  - test every AC;
  - log security events.
- **Ask first:**
  - any new dependency or external service not listed in the ADRs;
  - any change to behaviour (→ CR / Q to the BO);
  - any cost (NFR-010);
  - installing a newer Node runtime on the dev machine (ADR-0019).
- **Never:**
  - commit secrets, keys, passwords or real personal data;
  - use the keyless Esri source in the product (ADR-0005);
  - start implementation before G3 approval (DEC-43);
  - hide the map attribution.

## 14. Open questions
| ID | For | Question | Blocks |
|---|---|---|---|
| ADR-0005 | BO | **Answered: DEC-55, free tier approved.** Remaining: the BO / team lead opens the account and hands over the key (not in git) | T-39 only, until the key arrives |
| Info | BO | Company stack chosen: ASP.NET Core + SQL Server + React (ADR-0016/0017), replacing Node / SQLite | — |
| Info | BO | Password policy (engineering, DEC-21): at least 15 characters (NIST SP 800-63B-4) | — |

**Closed since v0.1:**
- ADR-0010 → DEC-48;
- Q-32 → DEC-49;
- Q-33 → DEC-50;
- R-1 → DEC-51.
