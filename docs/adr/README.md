# Architecture Decision Records

One file per technical decision (`NNNN-title.md`), in MADR-lite format (see the `tech-planner` skill).
- Numbers are never reused.
- An **accepted** ADR is never edited. A change is made by a new ADR that supersedes it.
- A **proposed** ADR may be revised before acceptance. Each revision is dated in its status line.

**Status of this set (2026-12-14, G3 review 2):**
- All ADRs are `proposed` and go to the manager with the updated Engineering Planning review (G3).
- They become `accepted` on explicit approval (DEC-43).
- ADR-0010 is already approved by the BO (DEC-48).
- ADR-0005 waits for a BO decision: an account with an external provider (DEC-19).

| ADR | Decision | State / BO decision |
|---|---|---|
| 0001 | One web application: SPA + JSON API in one server process | proposed |
| 0002 | Front end: React + TypeScript + Vite, CSS from the design system | proposed |
| 0003 | ~~Back end: Node.js 24 + Fastify~~ | **superseded by 0016** |
| 0004 | ~~Database: SQLite; fixed-degree nearby box~~ | **superseded by 0017 and 0018** |
| 0005 | Map: MapLibre + OpenFreeMap. Satellite = Esri World Imagery **with a free Location Platform key**; keyless use is not permitted | **Needs BO decision** (account). Fallback: streets only |
| 0006 | Saudi border dataset and the inside-KSA check (NetTopologySuite on the server) | proposed |
| 0007 | Sign-in, server-side sessions, PBKDF2-SHA512 220,000 iterations, password policy | proposed |
| 0008 | Asset number `A-000001` from a SQL Server sequence | proposed |
| 0009 | Images: files on disk, signature check, hidden data removed, file ↔ database consistency | proposed (EXIF removal = DEC-50) |
| 0010 | Concurrent edits: optimistic version check | **approved, DEC-48** |
| 0011 | Logs: Serilog JSON files, 30 days | proposed |
| 0012 | Search, filter and map data: filtered in the API, clustered in the browser | proposed |
| 0013 | Test tooling: xUnit + WebApplicationFactory on LocalDB, Vitest, Playwright, axe | proposed (Safari rule = DEC-51) |
| 0014 | Build and delivery: `dotnet publish` zip + SQL Server; commands migrate / seed / setup-admin | proposed |
| 0015 | Language, dates and the date input | proposed |
| 0016 | Back end: ASP.NET Core on .NET 10 LTS + EF Core (study versus Fastify) | proposed (company standard) |
| 0017 | Database: SQL Server (study versus Oracle, PostgreSQL, SQLite; impact of a future change) | proposed (company standard) |
| 0018 | Nearby check: box computed from latitude and distance, then haversine; boundary tests at 9.9 / 10 / 10.1 m | proposed |
