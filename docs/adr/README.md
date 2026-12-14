# Architecture Decision Records

One file per technical decision (`NNNN-title.md`), in MADR-lite format (see the `tech-planner` skill).
- Numbers are never reused.
- An **accepted** ADR is never edited. A change is made by a new ADR that supersedes it.
- A **proposed** ADR may be revised before acceptance. Each revision is dated in its status line.

**Status of this set: all accepted 2026-12-14 (G3 approved, DEC-53)**, except 0003 and 0004 (superseded). Earlier status, kept for history:

**Status before approval (2026-12-14, G3 review 2):**
- All ADRs are `proposed` and go to the manager with the updated Engineering Planning review (G3).
- They become `accepted` on explicit approval (DEC-43).
- ADR-0010 is already approved by the BO (DEC-48).
- ADR-0005 waits for a BO decision: an account with an external provider (DEC-19).

| ADR | Decision | State / BO decision |
|---|---|---|
| 0001 | One web application: SPA + JSON API in one server process | accepted |
| 0002 | Front end: React + TypeScript + Vite, CSS from the design system | accepted |
| 0003 | ~~Back end: Node.js 24 + Fastify~~ | **superseded by 0016** |
| 0004 | ~~Database: SQLite; fixed-degree nearby box~~ | **superseded by 0017 and 0018** |
| 0005 | Map: MapLibre + OpenFreeMap. Satellite = Esri World Imagery **with a free Location Platform key**; keyless use is not permitted | **approved, DEC-55** (free tier, pay-as-you-go off) |
| 0006 | Saudi border dataset and the inside-KSA check (NetTopologySuite on the server) | accepted |
| 0007 | Sign-in, server-side sessions, PBKDF2-SHA512 220,000 iterations, password policy | accepted |
| 0008 | Asset number `A-000001` from a SQL Server sequence | accepted |
| 0009 | Images: files on disk, signature check, hidden data removed, file ↔ database consistency | accepted (EXIF removal = DEC-50) |
| 0010 | Concurrent edits: optimistic version check | **approved, DEC-48** |
| 0011 | Logs: Serilog JSON files, 30 days | accepted |
| 0012 | Search, filter and map data: filtered in the API, clustered in the browser | accepted |
| 0013 | Test tooling: xUnit + WebApplicationFactory on LocalDB, Vitest, Playwright, axe | accepted (Safari rule = DEC-51) |
| 0014 | Build and delivery: `dotnet publish` zip + SQL Server; commands migrate / seed / setup-admin | accepted |
| 0015 | Language, dates and the date input | accepted |
| 0016 | ~~Back end: ASP.NET Core on .NET 10 LTS + EF Core~~ | **superseded by 0019** (CR-03, DEC-59) |
| 0017 | ~~Database: SQL Server~~ | **superseded by 0019** (CR-03, DEC-59) |
| 0018 | Nearby check: box computed from latitude and distance, then haversine; boundary tests at 9.9 / 10 / 10.1 m | accepted |
| 0019 | Back end: Node.js + Fastify + TypeScript; database SQLite (`node:sqlite`); the .NET → Node mapping for every pattern | accepted (CR-03, DEC-59) |
| 0020 | Font and icons: Tajawal (`@fontsource/tajawal`, OFL-1.1) and Bootstrap Icons (MIT) bundled with the app, not from a CDN | accepted (user, T-03) |
