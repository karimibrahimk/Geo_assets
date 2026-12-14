# 0003. Back end: Node.js 24 LTS + Fastify 5 + TypeScript

Status: **superseded by ADR-0016** (2026-12-14, G3 review 1: company standard .NET; study in ADR-0016)      Date: 2026-12-13      Related: NFR-003, NFR-004, NFR-008, NFR-011, BR-02

## Context
A JSON API with per-request checks of the current user (BR-02), validation of every field rule on the server
(BR-05…BR-19, "UI or server" ACs), file upload (FR-015), logs (NFR-008). Must run on a normal laptop/server.

## Considered options
| Option | Pros | Cons | Cost / licence | Effort |
|---|---|---|---|---|
| **A. Node.js + Fastify + TypeScript** | Same language as the front end (shared validation rules and types); Fastify has schema validation, logging (pino), `inject()` for API tests; team used it in `mosque_manage` | — | MIT | Low |
| B. Node.js + Express | Very common | No built-in schema validation / structured logging; more glue | MIT | Low-medium |
| C. ASP.NET Core | Strong typing, fast | Second language and toolchain; front/back rules not shared | MIT (runtime) | Medium |
| D. Python FastAPI | Good validation | Second language; not the team's web stack | MIT | Medium |

Runtime: **Node.js 24 LTS** ("Krypton"). Node 22 (installed on the dev machine today) leaves maintenance in
April 2027 — too close for a hand-over; Node 26 is the newest LTS (Dec 2026) but native modules lag a new line.
Checked on nodejs.org/dist/index.json, 2026-12-13.

## Decision + why
**A** on Node 24 LTS: one language, built-in validation and logging, simple API tests, familiar.

## Consequences
- Good: field rules written once (shared module) and enforced on the server; the UI uses the same messages.
- Bad: the dev machine needs Node 24 installed (free, ~5 min).
