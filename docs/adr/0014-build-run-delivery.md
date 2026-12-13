# 0014. Build artifacts, run and delivery

Status: proposed (G3)      Date: 2026-12-13      Related: NFR-011, NFR-009, DEC-19, release-manager skill

## Context
NFR-011 / DEC-19: deliver a system that runs, can be tested and handed over; no production-hosting constraints.

## Considered options
| Option | Pros | Cons | Cost | Effort |
|---|---|---|---|---|
| **A. Source release (git tag) + release zip: built front end + compiled server + `package-lock.json`; run with Node 24: `npm ci --omit=dev`, `npm run migrate`, `npm run seed` (demo), `npm start`** | Works on Windows, macOS, Linux with only Node installed; simplest to inspect | Needs Node on the target machine | Free | Low |
| B. Docker image | Same runtime everywhere | Docker required on the target; image build/publish to maintain; better-sqlite3 native build per image arch | Free (Docker Desktop has licence terms for larger companies) | Medium |
| C. Single executable (Node SEA / pkg) | No Node install | Native SQLite module + static files complicate bundling; fragile | Free | Medium-high |

## Decision + why
**A.** The smallest artifact that satisfies NFR-011; the run guide (Phase 06) is tested on a clean machine. A
Dockerfile can be added later without changing the app.

## Consequences
- Configuration by environment variables with safe defaults (`PORT`, `DATA_DIR`, `LOG_DIR`, `NODE_ENV`); a first-run
  command creates the first Admin from a one-time password printed to the console (no default password in the repo).
- Demo data (NFR-009): `npm run seed` loads the 3 demo categories (FR-024), demo users and realistic KSA sample assets;
  `npm run seed -- --assets 50000` for the NFR-015 measurement.
- HTTPS: the app serves HTTP on localhost; for any non-local use it runs behind a TLS reverse proxy (documented in the
  run guide). The session cookie is `Secure` outside localhost (NFR-004 "protected in transit").
