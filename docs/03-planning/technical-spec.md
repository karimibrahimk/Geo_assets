# GeoAssets — Technical Specification (Engineering Planning)

| | |
|---|---|
| Version | 0.1 — for the Engineering Planning review (G3) |
| Date | 2026-12-13 |
| Inputs | approved-business-spec v1.2 (G1) · design v1.0.1 (G2) · DEC-01…DEC-47 |
| Decisions | ADR-0001…0015 (`docs/adr/`) · Tasks: `tasks.md` · Design check: `../02-design/design-verification.md` |
| Skill | `tech-planner` |

## 1. Objective
Build the approved GeoAssets scope (F-01…F-07, 36 MUST FRs + 1 COULD, 19 BRs, 15 NFRs) as a runnable, testable web
application that can be handed over (NFR-011), with no paid service unless the BO approves it (NFR-010).
Not in scope: Future Enhancements CR-01, CR-02 (DEC-44/45) and every FE listed in the business spec.

## 2. Architecture (as decided in the ADRs)
```
Browser (React SPA, MapLibre)  ──HTTPS/JSON──►  Node.js 24 + Fastify (one process)  ──►  SQLite file (data/geoassets.db)
      │  basemap tiles                              │  static SPA files                      data/images/ (asset photos)
      ▼                                             │  KSA border polygon (in memory)        logs/ (JSON lines)
OpenFreeMap (streets, free) · satellite per ADR-0005 decision
```
| Component | Responsibility | ADR |
|---|---|---|
| SPA (`src/client`) | Screens SCR-01…09, design-system CSS, AR/EN, map, forms; repeats rule checks for instant messages | 0002, 0015 |
| API (`src/server`) | Sessions, current-user guard on every route (BR-02), every business rule, queries, images, logs | 0003, 0007, 0011 |
| Shared rules (`src/shared`) | Field limits, username rule, search folding, date format — one source for UI and API | 0003, 0012, 0015 |
| Database | SQLite in WAL mode, migrations at start | 0004 |
| Map | MapLibre GL JS; streets + dark streets (OpenFreeMap); "no basemap" fallback; satellite only if approved | 0005 |
| Border check | geoBoundaries SAU ADM0, point-in-polygon on the server (and in the UI for the message) | 0006 |

Scalability (NFR-015): the same design serves 250 accounts / 50,000 assets — more rows, same process, same queries;
measured in T-34. No component exists only for scale.

## 3. Data model
| Table | Columns (type) | Rules |
|---|---|---|
| `users` | id, username (text, unique case-insensitive via `lower(username)`), full_name (≤ 100), role (`ADMIN`/`VIEWER`), active (bool), password_hash, password_salt, created_at, updated_at | BR-03…05, BR-19; never deleted (BR-04) |
| `sessions` | id (random 256-bit, stored hashed), user_id, created_at, last_seen_at | Deleted on sign-out, deactivation, 8 h idle (ADR-0007) |
| `categories` | id, name_ar (≤ 50, unique exact), name_en (≤ 50, unique via `lower()`), created_at, updated_at | BR-14, BR-15 |
| `assets` | id, number (unique, `A-000001`), name (≤ 100), category_id (FK), status (`GOOD`/`MAINT`/`OUT`, CHECK), lat, lng, notes (≤ 1,000, nullable), image_file, image_type, image_size, registered_on (date, Riyadh), archived (bool), search_key, created_at, updated_at | BR-06…13, BR-16, BR-17 |
| `counters` | name, value | Asset number sequence; only grows (ADR-0008) |
| (if ADR-0010 approved) | `version` integer on users, categories, assets | NFR-012 |

Length rule (engineering): limits count **Unicode code points as typed** — an Arabic diacritic is one character —
the same in the UI counter and the API (design-verification Q-b). Stored text is exactly as entered (BR-17); whether
surrounding spaces are trimmed is a BO question (§14, Q-32).
Indexes: `assets(archived, category_id)`, `(archived, status)`, `(archived, registered_on)`, `(archived, lat, lng)`,
`search_key`.

## 4. Interfaces (JSON API, all under `/api`, all except sign-in require a session)
| Method + path | Who | FRs |
|---|---|---|
| `POST /session` · `DELETE /session` · `GET /me` | anyone · signed-in · signed-in | FR-001 |
| `GET /users` · `POST /users` · `PATCH /users/:id` · `POST /users/:id/password` · `POST /users/:id/active` | Admin | FR-004…007 (no DELETE route — FR-009) |
| `GET /categories` · `POST /categories` · `PATCH /categories/:id` · `DELETE /categories/:id` | read: all · change: Admin | FR-020…024 |
| `GET /assets?q&category&status&from&to&page` → `{rows, total, points, byStatus}` | all | FR-016, FR-031, FR-034 |
| `GET /assets/:id` · `POST /assets` · `PATCH /assets/:id` · `POST /assets/:id/archive` | read: all · change: Admin | FR-010…018, FR-030, FR-036 |
| `POST /assets/nearby-check` | Admin | FR-035 |
| `PUT /assets/:id/image` · `DELETE /assets/:id/image` · `GET /images/:file` | Admin · Admin · signed-in | FR-015 |
| `GET /dashboard` | all | FR-040…042 |
Errors: `{ code, field?, params? }`; the UI turns the code into the AR/EN message (same texts as the screen spec).
Fields the client must not set (`number`, `registered_on`, `archived`) are ignored.

## 5. Security (NFR-003, NFR-004)
- Sessions, password hashing (scrypt, N = 2^17, r = 8, p = 1), password policy (≥ 15 characters, no composition
  rules, common-password list) and sign-in throttling: ADR-0007.
- Every protected route passes `requireUser(role)`; the permission matrix is an automated test (T-05).
- Cookie `HttpOnly; Secure (outside localhost); SameSite=Strict`; API accepts JSON only (uploads: multipart with
  same-origin check); security headers with a Content-Security-Policy listing only our origin and the map sources.
- Images: signature check, 5 MB = **5,242,880 bytes** (design-verification Q-c), served only to signed-in users.
- Secrets (satellite API key, if approved) only in environment variables; `.env` is git-ignored; no default password
  — the first Admin is created by a one-time setup command (ADR-0014).
- Dependency check: `npm audit --audit-level=high` = 0 before release.

## 6. Logs (NFR-008) — ADR-0011
JSON lines in `logs/`, daily rotation, 30 days; technical, security and operational events; never passwords,
cookies or session ids.

## 7. Language, RTL and dates (FR-050, FR-051) — ADR-0015
Own typed dictionaries; `lang`/`dir` on `<html>`; logical CSS properties only; map canvas stays LTR, panels RTL.
Dates stored `YYYY-MM-DD`, registration date computed on the server in Asia/Riyadh, shown `DD/MM/YYYY`, Western digits.

## 8. Performance test conditions (DEC-34; NFR-002, NFR-014, NFR-015)
| Item | Condition |
|---|---|
| Data | Seeded by `npm run seed`: **10,000 active assets** + 500 archived, 3 categories, 50 accounts (initial volume); second run with **50,000 assets / 250 accounts** (documented only) |
| Server | The app built in production mode (`npm run build && npm start`) on the test laptop; its CPU / RAM recorded in the report |
| Client | Latest stable Chrome (desktop), new profile, empty cache, viewport 1440 × 900 |
| Network | Emulated in Chrome: 10 Mbit/s down, 2 Mbit/s up, 50 ms latency (a typical office / 4G link) |
| Page load (NFR-002) | From navigation start to "map shows the assets **and** the KPI tiles show the counts" (app marker), after sign-in; basemap tiles from the external provider are **excluded** (not under our control) and reported separately |
| Search / filter (NFR-014) | From the input change (search text or filter) to list, map and tiles all showing the new results |
| Result | Median of 5 runs per measurement; pass = median ≤ 3 s (page) and ≤ 2 s (search/filter) at the initial volume |
Script: `tests/perf/` (T-34); report kept as Phase 05 evidence.

## 9. Commands
| Command | What it does |
|---|---|
| `npm ci` | Install exact dependency versions |
| `npm run dev` | Front end + API with reload (development) |
| `npm run check` | TypeScript, ESLint, unit + API tests |
| `npm run test:e2e` | Playwright end-to-end (all browser projects) |
| `npm run build` | Build SPA + server |
| `npm run migrate` · `npm run seed [-- --assets N]` | Create / update the database · load demo data (NFR-009) |
| `npm run setup-admin` | Create the first Admin with a one-time password (printed once) |
| `npm start` | Run the built app (`PORT`, `DATA_DIR`, `LOG_DIR`, `NODE_ENV`, `SATELLITE_KEY` optional) |

## 10. Project structure
```
src/client/   screens/ components/ map/ i18n/ styles/ api.ts
src/server/   auth/ users/ categories/ assets/ images/ geo/ db/ logging.ts app.ts
src/shared/   rules.ts fold.ts dates.ts types.ts
data/         ksa-adm0.geojson (committed) · geoassets.db, images/ (git-ignored)
tests/        unit/ api/ e2e/ perf/
scripts/      seed.ts setup-admin.ts package.* measure-session.js
```

## 11. Code style
TypeScript strict; ESLint (typescript-eslint recommended); small modules per feature; no business rule only in the UI;
names in English, user texts only in the dictionaries; commit messages `T-xx: …` (methodology §4).

## 12. Testing strategy, done conditions and delivery
| Level | Tool | Covers |
|---|---|---|
| Unit | Vitest | Shared rules, folding, dates, distance, border points |
| API | Vitest + Fastify `inject()` | Every "UI or server" AC, permission matrix, BR checks |
| End-to-end | Playwright (Chromium, Firefox, WebKit, Chrome, Edge; 390 px and 1440 px) | User flows UF-01…UF-10, screen ACs |
| Accessibility | axe-core + keyboard tests | NFR-013 |
| Performance | §8 script | NFR-002, NFR-014, NFR-015 |
- **Task done:** its AC tests pass, `npm run check` and the E2E tests of touched screens green, commit `T-xx`,
  matrix updated (methodology §3.3).
- **Implementation done (G4):** all core tasks Done, full suite green.
- **Testing (Phase 05):** test cases TC-xxx derived from every AC (mandatory) and BR; bugs as GitHub Issues; QA gate
  as in methodology §3–4.
- **Delivery (Phase 06):** git tag `v1.0.0` (REL-1), release zip, run guide tested on a clean folder, release notes
  listing shipped features (ADR-0014).

## 13. Boundaries
- **Always:** enforce every rule on the server; keep AR/EN texts in the dictionaries; test every AC; log security events.
- **Ask first:** any new dependency or external service not in the ADRs; any change to behaviour (→ CR / Q to the BO);
  any cost (NFR-010).
- **Never:** commit secrets, keys, passwords or real personal data; use the keyless Esri endpoint in the product;
  start implementation before G3 approval (DEC-43).

## 14. Open questions
| ID | For | Question | Blocks |
|---|---|---|---|
| ADR-0005 | BO | Approve a free ArcGIS Location Platform account (Esri World Imagery, 2,000,000 tiles/month free, cost only above that) for the satellite basemap — or keep streets as the default without satellite? | T-38 only |
| ADR-0010 | BO | Approve the concurrent-edit rule (second save refused with a message, input kept) — NFR-012 | T-37 only |
| Q-32 | BO | Should spaces at the start / end of a name be removed before saving and before the duplicate check (e.g. "Trees " vs "Trees")? Today's spec says text is stored exactly as entered | T-06, T-10, T-16 (one shared rule) |
| Q-33 | BO | Photos may carry hidden location / camera data (EXIF). Remove it when saving, or keep the file as uploaded? | T-21 |
| R-1 | Manager | Final Safari check (NFR-007) needs a Mac or an iPhone — is one available for Phase 05? | Phase 05 only |
| Info | BO | Password policy (engineering, DEC-21): at least 15 characters, per NIST SP 800-63B-4 for password-only sign-in | — |
