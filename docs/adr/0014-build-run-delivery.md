# 0014. Build artifacts, run and delivery

Status: **accepted 2026-12-14 (G3, DEC-53)**. History: proposed (G3). Revised 2026-12-14 for ASP.NET Core and SQL Server (ADR-0016, ADR-0017).
Date: 2026-12-13
Related: NFR-011, NFR-009, DEC-19, release-manager skill

## Context
NFR-011 / DEC-19: deliver a system that runs, can be tested and can be handed over. There are no production-hosting constraints.

## Considered options
| Option | Pros | Cons | Cost | Effort |
|---|---|---|---|---|
| **A. Source release (git tag) + release zip.** The zip holds the output of `dotnet publish -c Release`, framework-dependent, with the built React files in `wwwroot` | Small zip. Runs on Windows, Linux or macOS with the ASP.NET Core 10 runtime. Familiar to the company's .NET maintainers | Needs the .NET 10 runtime and a SQL Server on the target | Free | Low |
| B. Self-contained publish (runtime inside the zip) | No .NET install | About 100 MB per OS; one build per OS | Free | Low |
| C. Docker image (app + SQL Server container) | Same runtime everywhere | Docker on the target. The SQL Server container image has its own licence terms. More for maintainers to learn | Free / licence terms | Medium |

## Decision + why
**A.** It is the smallest artifact that meets NFR-011 for a company that already runs .NET and SQL Server. B is a one-flag change if the BO ever asks for it.

**Commands of the delivered app** (the same executable):
- `GeoAssets migrate` applies the EF Core migrations.
- `GeoAssets seed [--assets N]` loads the demo data (NFR-009):
  - 3 demo categories (FR-024);
  - demo users with **generated** passwords, printed once and never in git;
  - realistic KSA sample assets;
  - `--assets 50000` for the NFR-015 measurement.
- `GeoAssets setup-admin <username>` creates the first Admin with a one-time password printed to the console. There is no default password.
- `GeoAssets` (no argument) starts the app.
  - It **refuses to start** if migrations are pending, and logs why.

## Consequences
- **Configuration:**
  - comes from environment variables or `appsettings.Production.json`, which is not in git;
  - settings: `ConnectionStrings__Main`, `DATA_DIR`, `LOG_DIR`, `ASPNETCORE_URLS`, `Basemaps__EsriKey` (ADR-0005, only if approved).
- **Target prerequisites** (run guide):
  - the ASP.NET Core 10 runtime;
  - SQL Server 2019 or later. Express 2025 is free.
- **HTTPS:**
  - Kestrel serves HTTP on localhost.
  - For any other use, it runs behind a TLS reverse proxy (IIS or nginx), as the run guide documents.
  - The session cookie is `Secure` outside localhost (NFR-004, "protected in transit").
- **Backup:** the database (a scheduled `BACKUP DATABASE` script, because Express has no SQL Agent) plus `DATA_DIR/images/`, taken together (ADR-0009).
