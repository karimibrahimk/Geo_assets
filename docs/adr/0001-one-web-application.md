# 0001. Build one web application: SPA + JSON API in one server process

Status: **accepted 2026-12-14 (G3, DEC-53)**. History: proposed (G3) — revised 2026-12-14 (review 2): the process is ASP.NET Core (ADR-0016), not Node.js; the decision (one app) is unchanged      Date: 2026-12-13      Related: NFR-001, NFR-003, NFR-011, NFR-015, FR-060, DEC-19

## Context
The system is used by ≤ 50 accounts (initial) / 250 (growth), 10,000 → 50,000 point assets, desktop and mobile
browsers, online only (DEC-18). No hosting constraints (DEC-19, NFR-011): it must run, be testable and be handed
over. Every protected action is checked on the server against the user's current state (BR-02, NFR-003).

## Considered options
| Option | Pros | Cons | Cost / licence | Effort |
|---|---|---|---|---|
| **A. One app: browser SPA + JSON API, both served by one server process** | One thing to install, run and test; one port; same language front and back; matches the team's `mosque_manage` shape | Front and back release together (fine at this size) | Free (open source) | Lowest |
| B. Separate front-end site and API service | Can scale / deploy parts independently | Two deployables, CORS, two configs; nothing in the NFRs needs it | Free | Higher |
| C. Server-rendered pages (multi-page, templates) | No client framework | The map screen is a rich client anyway (filters, map, list in sync); two UI styles | Free | Similar, worse fit |
| D. Backend-as-a-service (Supabase / Firebase) | Auth and DB ready | Account + external service (DEC-19: no paid service without need; BO approval for cost); BR-02 server checks split between rules and code; hard to hand over offline | Free tiers with limits; paid above | Medium + lock-in |

## Decision + why
**A.** Smallest solution that meets every NFR; one process is enough for 250 accounts / 50,000 assets
(NFR-015 — no redesign needed: the same process, more rows). Mirrors the team's recent products, so it is familiar.

## Consequences
- Good: one process to start (`GeoAssets` published app, ADR-0014); the API is also the test surface for "UI or server" ACs (FR-003 AC4, FR-005 AC4 …).
- Bad: single process = single point of failure (accepted: no availability NFR).
- Risk: none for the stated volumes; if far larger volumes come later, the API can be split without changing the UI.
