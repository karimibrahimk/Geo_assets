# 0019. Back end: Node.js + Fastify + TypeScript, database SQLite (supersedes ADR-0016 and ADR-0017)

Status: **accepted 2026-12-14 (CR-03, DEC-59)**      Date: 2026-12-14      Supersedes: ADR-0016 (back end), ADR-0017 (database)
Related: NFR-003, NFR-004, NFR-008, NFR-011, NFR-012, NFR-015, BR-02, BR-03, BR-06, DEC-54, DEC-58
Earlier studies kept: ADR-0003 (Node.js + Fastify) and ADR-0004 (SQLite). Their option tables still apply. ADR-0004's
fixed-degree nearby box stays rejected: ADR-0018 is unchanged.

## Context
After G3 (DEC-53/54 approved ASP.NET Core + SQL Server), the manager approved CR-03: move the back end to Node.js and the
database to SQLite, because the team is experimenting (DEC-59). T-01 and T-02 were built on .NET. They are rebuilt.
The business scope, screens, rules and API shape do not change. Only the implementation stack changes.

## Decision
| Area | Was (ADR-0016 / 0017) | Now |
|---|---|---|
| Runtime | .NET 10 | **Node.js**. Development on the installed Node 22.23 (supported until 2027-04-30). The runtime for delivery (24 LTS or 26 LTS) is decided before release (user, 2026-12-14) |
| Language | C# | **TypeScript** everywhere. Node runs the `.ts` files directly in development (type stripping, no extra tool). `tsc` compiles the server for delivery |
| Web framework | ASP.NET Core minimal APIs | **Fastify 5** (MIT), one plugin per feature, `preHandler` for the `AnyUser` / `Admin` policies |
| Database | SQL Server + EF Core | **SQLite** through Node's **built-in `node:sqlite`** (no package, no native build). One file `DATA_DIR/geoassets.db`, WAL mode, `foreign_keys = ON`, `busy_timeout = 5000` ms, `STRICT` tables |
| Migrations | EF Core migrations | Numbered `.sql` files applied by our `migrate` command, recorded in a `_migrations` table. The server refuses to start while one is pending |
| Asset numbers (ADR-0008) | SQL Server `SEQUENCE` | Counter row: `UPDATE Counters SET Value = Value + 1 WHERE Name = 'asset' RETURNING Value` inside the insert transaction. The format `A-` + at least 6 digits is unchanged |
| Concurrency (ADR-0010) | EF concurrency token | The same `UPDATE … WHERE Id = ? AND Version = ?` statement; 0 changed rows → `409 STALE` |
| Last Admin (BR-03, P-05) | Serializable + `UPDLOCK, HOLDLOCK` | `BEGIN IMMEDIATE` transaction run **synchronously** (no `await` inside), so the count, the update and the session delete are one unit. SQLite allows one writer at a time, which also covers the CLI or a second process |
| Constraint errors (P-03) | SQL errors 2601 / 2627 / 547 | SQLite extended codes 2067 (UNIQUE), 787 (FOREIGN KEY), 275 (CHECK) |
| Lat / Lng | `decimal(10,7)` | `REAL`. The server rounds to 7 decimals **before** the checks and the insert (ADR-0018 rule unchanged) |
| Passwords (ADR-0007) | ASP.NET `PasswordHasher` | `node:crypto` PBKDF2-HMAC-SHA512, 220,000 iterations, 16-byte salt, 32-byte key, `timingSafeEqual`. Stored as `pbkdf2-sha512$220000$<salt>$<hash>` (base64) |
| Logs (ADR-0011) | Serilog | **pino** (Fastify's logger) + **pino-roll** (MIT): JSON, one file per day in `LOG_DIR`, 30 kept. The fixed event ids stay as an `event` field |
| Errors (P-08) | ProblemDetails middleware | Fastify error handler returns the same `application/problem+json` body (`code`, `traceId`, no stack) |
| Border check (ADR-0006) | NetTopologySuite | **`@turf/boolean-point-in-polygon`** (MIT). A point on the border line counts as inside, as before |
| Time (ADR-0015) | `TimeProvider` | An injected `Clock`; the Riyadh date comes from `Intl` with `Asia/Riyadh`. Tests pass a fixed clock |
| Tests (ADR-0013) | xUnit + WebApplicationFactory + LocalDB | **Vitest** + Fastify `inject()`, each test file on its own temporary SQLite file. Playwright unchanged |
| Test-only seeding routes (P-13) | Compiled only in Debug | A `testing/` module loaded only when `GEOASSETS_TEST_ROUTES=1` **and** excluded from the delivery build. Check: the built output contains no `testing/` file |
| Shared rules (P-14) | `rules.json` read by C# and TS; fold written twice | One language: the fold, rules and checks are written once in `src/common/` and used by the server and the client. The JSON test vectors stay |
| Images (ADR-0009, T-21) | Magick.NET | **`sharp`** 0.35 (Apache-2.0; its prebuilt libvips is LGPL-3.0) for the signature-checked decode, `rotate()` (auto-orient) and re-encode, which drops EXIF, GPS and comments. **`@fastify/multipart`** 10 (MIT) for the upload. **Approved by the user on 2026-12-15** (T-21). `sharp` ships a prebuilt binary per OS and CPU, so the delivery package is built on the target platform (run guide §1) |

Packages approved by the user on 2026-12-14 (licences checked on the npm registry that day): `fastify` 5.12 (MIT),
`@fastify/static` 11 (MIT), `@fastify/cookie` 11 (MIT), `pino-roll` 4 (MIT), `@turf/boolean-point-in-polygon` 7.5 (MIT).

Why `node:sqlite` and not `better-sqlite3`: `better-sqlite3` 13.x publishes no prebuilt Windows binaries (checked on its
GitHub releases, 2026-12-14), so it needs a C++ build toolchain. `node:sqlite` is part of Node and has the same
synchronous API style. Risk: it is still marked experimental in Node 22. Mitigation: all access goes through `src/server/db/`,
so a switch to `better-sqlite3` touches one folder.

## Consequences
**Good:**
- One language for client and server; rules and the search fold exist once.
- No database server to install; the database is one file (simple to hand over and to back up).
- Fewer packages than the .NET plan.

**Bad:**
- Reverses the maintainability reason of ADR-0016 (company maintainers know C#). Accepted by the manager for this experiment (DEC-59).
- SQLite allows one writer at a time. That is enough for 250 accounts and 50,000 assets (NFR-015, measured in T-34), but it is weaker for future growth than SQL Server (the DEC-54 principle).
- The server needs a Node runtime in delivery (ADR-0014).
- T-01 and T-02 are rebuilt; the estimate is re-forecast at the DEC-57 checkpoint.
