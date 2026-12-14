# 0016. Back end: ASP.NET Core on .NET 10 LTS + EF Core (supersedes ADR-0003)

Status: **superseded by ADR-0019** (2026-12-14, CR-03 / DEC-59: Node.js + SQLite). Was accepted 2026-12-14 (G3, DEC-53). History: proposed (G3, review 2)      Date: 2026-12-14      Supersedes: ADR-0003
Related: NFR-003, NFR-004, NFR-008, NFR-011, NFR-012, BR-02, DEC-52 (3)

## Context
ADR-0003 chose Node.js + Fastify. The G3 review asked for a study of Fastify versus .NET that weighs **team skills,
the company's technologies and future maintenance** (DEC-52 item 3). The team lead stated the company standard on
2026-12-14: back end **.NET**, front end **React**, database **SQL Server**. The product will be handed over and
maintained inside the company (NFR-011).

The API needs:
- a check of the current user on every request (BR-02);
- every field rule enforced on the server;
- transactions with optimistic concurrency (DEC-48) and the last-Admin guard (BR-03);
- image upload and processing (FR-015, BR-10);
- logs (NFR-008).

## Considered options
| Criterion | A. Node.js 24 + Fastify (ADR-0003) | **B. ASP.NET Core, .NET 10 LTS + EF Core** |
|---|---|---|
| Company standard (stated 2026-12-14) | Not the company back-end stack | **Matches** (.NET + React + SQL Server) |
| Team skills (workspace survey, 2026-12-14) | Several Node web apps (`mosque_manage` = Fastify + SQLite + React) | Many .NET apps, but desktop only (Console / WinForms / WPF, net5–net8); no ASP.NET web project yet → learning cost on web hosting and middleware, not on the language |
| Future maintenance | Maintainers would need Node skills that the company does not use as standard | Company maintainers know C#, Visual Studio and SQL Server |
| Support window | Node 24 LTS until Apr 2028 | .NET 10 LTS, released 11 Nov 2025, supported until 14 Nov 2028 (.NET 8 ended 10 Nov 2026) |
| Data access, transactions, concurrency | Hand-written SQL or a query builder; concurrency by hand | EF Core: migrations, transactions, built-in concurrency token (`DbUpdateConcurrencyException`) |
| Shared rules with the React UI | Same language: one rules module | Two languages: limits and patterns in one `rules.json` read by both; the search fold is written twice and checked by one shared test-vector file (P-14) |
| API tests | `inject()` | `WebApplicationFactory` (in-process, no network) |
| Licence / cost | MIT, free | MIT (ASP.NET Core, EF Core, SqlServer provider), free |
| Effort for this project | Low | Low–medium; the extra cost is the second language and the first ASP.NET web project |

Other options:
- **Express:** rejected in ADR-0003.
- **Python FastAPI:** not a company stack.

## Decision + why
**B: ASP.NET Core (minimal APIs) on .NET 10 LTS, EF Core 10, C#.**
- The company standard decides it for a product the company will maintain.
- The team knows C#. Only the web layer is new, and it is small: about 25 routes.
- EF Core gives transactions, migrations and the concurrency token that DEC-48 needs, with no extra library.

Packages, all with licences checked on 2026-12-14:

| Package | Licence | Use |
|---|---|---|
| `Microsoft.EntityFrameworkCore.SqlServer` | MIT | Data access |
| `Microsoft.Extensions.Identity.Core` | MIT | Password hasher only (ADR-0007) |
| `Magick.NET-Q8-AnyCPU` | Apache-2.0 | Images (ADR-0009) |
| `Serilog.AspNetCore` + `Serilog.Sinks.File` | Apache-2.0 | Logs (ADR-0011) |
| `xunit`, `Microsoft.AspNetCore.Mvc.Testing` | Apache-2.0 / MIT | Tests (ADR-0013) |

Rejected libraries:
- **SixLabors.ImageSharp:** "Six Labors Split License", not plain open source.
- **FluentAssertions v8:** paid licence for commercial use. Plain xUnit asserts are enough.

## Consequences
**Good:**
- It is the company stack, so maintainers can take it over.
- Built-in concurrency token, transactions and DI.
- One process serves the API and the built React files (ADR-0001 unchanged in shape).

**Bad:**
- Two languages, so rules are shared through `rules.json` plus shared test vectors instead of one code module.
- Node.js stays a **build and test tool only**: Vite build, Vitest, Playwright. It is not needed to run the delivered app.

**Prerequisites:**
- .NET 10 SDK on the dev machine. Today it has SDK 8.0.202 and 5.0.408. The install is free, Microsoft's official installer, and needs the user's OK at T-01.

**Risk:** first ASP.NET web project for the team.
- Mitigation: implementation patterns P-01…P-14 in the tech spec fix the shape of every endpoint before coding.
- Checkpoint: re-forecast after M0 + M1 (tasks.md §Estimates).

## Acceptance note (G3, DEC-54, 2026-12-14)
The BO approved this choice and clarified its basis:
- The company does **not** use one database only. It uses Oracle, SQL Server and others, chosen per project.
- So the reason for this decision is **fit**: team skills, maintenance, room for growth (more users, data and functions without rebuilding core parts) and cost. "Company standard" in the text above is the team lead's statement of 2026-12-14, not a company-wide rule.
