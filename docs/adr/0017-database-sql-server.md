# 0017. Database: SQL Server (LocalDB in development, Express or company server in delivery); supersedes ADR-0004

Status: **superseded by ADR-0019** (2026-12-14, CR-03 / DEC-59: SQLite). Was accepted 2026-12-14 (G3, DEC-53). History: proposed (G3, review 2)      Date: 2026-12-14      Supersedes: ADR-0004 (database choice; the spatial part moves to ADR-0018)
Related: NFR-001, NFR-011, NFR-012, NFR-014, NFR-015, BR-03, BR-06, BR-14, DEC-52 (4)

## Context
The data is small:
- tables: users, sessions, categories, and assets (point location, status, dates, image reference);
- 10,000 → 50,000 assets and 50 → 250 accounts;
- few people write at once (the Admins).

The spatial needs are two small checks: within 10 m (ADR-0018) and inside KSA (ADR-0006).

Needed:
- transactions;
- unique constraints;
- a row-version or counter check (DEC-48);
- a safe last-Admin check (BR-03).

The G3 review asked to add **Oracle** to the study and to explain the impact of a future database change (DEC-52 item 4).
The company standard database is **SQL Server**, as the team lead stated on 2026-12-14.
The back end is .NET (ADR-0016).

## Considered options
Facts were checked on the vendors' pages on 2026-12-14.

| Option | Limits that matter here | Licence / cost | .NET provider | Fit |
|---|---|---|---|---|
| **A. SQL Server**: LocalDB 2019 in development (already installed); delivery on **SQL Server 2025 Express** (free) or an existing company SQL Server | Express: 1 socket / 4 cores, 1,410 MB buffer pool, **50 GB per database** (50,000 assets ≈ a few tens of MB; images are on disk, ADR-0009). No SQL Agent: backup is a scheduled script (run guide) | Express free incl. production | `Microsoft.EntityFrameworkCore.SqlServer` (MIT) | Company standard; team knows it |
| B. Oracle AI Database 26ai **Free** | 2 CPUs, 2 GB RAM, **12 GB user data**; **no patches, including security patches**; Free Use Terms | Free; paid editions for support or patches | `Oracle.EntityFrameworkCore` (Oracle free licence) | Not a company stack; no security patches is not acceptable for a system holding passwords (NFR-004) |
| C. PostgreSQL (+ PostGIS) | None at this size | Free (open source) | Npgsql EF provider (PostgreSQL licence) | Strong GIS, but a server the company does not run |
| D. SQLite file (ADR-0004) | One writer at a time | Public domain | `Microsoft.EntityFrameworkCore.Sqlite` (MIT) | Simplest to ship; not the company stack; weaker locking for the last-Admin rule |

## Decision + why
**A. SQL Server.**
- It is the company standard and the team knows it.
- It is free at this size.
- It gives real transactions, unique and foreign-key constraints, sequences, and the `UPDLOCK, HOLDLOCK` locks the last-Admin guard needs (tech spec P-05).
- Development uses the LocalDB 2019 already on the machine, so nothing new is installed.
- EF Core is set to **compatibility level 150 (SQL Server 2019)**. That way the same migrations run on 2019, 2022 and 2025.

No spatial types are used. Both spatial checks are small and done in C# (ADR-0018, ADR-0006). This keeps the schema portable.

## Data rules held in the database (last line of defence; the API checks first)
| Rule | How |
|---|---|
| Username unique, any letter case (BR-05) | `UsernameKey` column = trimmed username in upper-case invariant; unique index |
| Category Arabic name unique, exact text (BR-14) | `NameAr` with a binary collation (`Latin1_General_100_BIN2`); unique index. Binary means أ ≠ ا, as BR-14 requires |
| Category English name unique, any letter case (BR-14) | `NameEnKey` = upper-case invariant; unique index |
| Asset number unique and never reused (BR-06) | `SEQUENCE AssetNumberSeq`, plus a unique index on `Number`; archived rows are kept |
| Category in use cannot be deleted (BR-15) | Foreign key `Assets.CategoryId → Categories.Id` with `ON DELETE NO ACTION` |
| Status values (BR-09) | `CHECK (Status IN ('GOOD','MAINT','OUT'))` |
| Concurrency (DEC-48) | `Version int` concurrency token on Users, Categories, Assets (tech spec P-04) |

## Impact of a future database change (DEC-52 item 4)
Not built now. The review said multiple databases are not required. What a change would cost:

| Area | Portable by design | Would change |
|---|---|---|
| Queries | All through EF Core LINQ; no stored procedures, no raw SQL except the P-05 lock hint | The lock hint in P-05 (one method) |
| Concurrency | `int Version` token, not SQL Server `rowversion` | Nothing |
| Numbers | Sequence used through one repository method | Sequence syntax (Oracle and PostgreSQL have sequences; SQLite would need a counter table) |
| Text rules | Case-insensitive uniqueness through `…Key` columns, not collations | Only the `NameAr` binary collation (one column setting) |
| Coordinates | `decimal(10,7)` latitude / longitude, not a spatial type | Nothing |
| Migrations | EF Core migrations | Regenerate the migration set for the new provider |

Estimated effort to change the provider later: about 1 day, plus a full test run. **This is an unproven first estimate, not a tested capability (DEC-54).** That is low, because all data access goes through EF Core in one `Data/` folder.

## Consequences
- **Good:** company standard; strong constraints; free.
- **Bad:** the delivered app needs a SQL Server instance (Express is free, about 10 min to install). The run guide covers it.
- **Tests:** API and concurrency tests run against a real LocalDB database, not an in-memory fake. Locking and unique errors must behave like production (ADR-0013).

## Acceptance note (G3, DEC-54, 2026-12-14)
The BO approved this choice and clarified its basis:
- The company does **not** use one database only. It uses Oracle, SQL Server and others, chosen per project.
- So the reason for this decision is **fit**: team skills, maintenance, room for growth (more users, data and functions without rebuilding core parts) and cost. "Company standard" in the text above is the team lead's statement of 2026-12-14, not a company-wide rule.
