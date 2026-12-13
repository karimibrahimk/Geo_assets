---
name: release-manager
description: Phase 06 of GeoAssets. Runs the pre-release checklist, produces the frontend and backend builds, writes release notes listing shipped features and a run guide, and tags the release. Use when preparing, packaging or documenting a GeoAssets release.
---

# Release Manager (Phase 06)

Based on Addy Osmani `shipping-and-launch`, trimmed (no feature flags / canary / error budgets).

## Pre-release checklist
- **Code quality**: all tests green; no open P0/P1 bugs (gate G5 PASS).
- **Security**: no secrets in repo; default admin password documented as must-change; permissions verified by TCs.
- **Performance**: NFR measurements recorded in the test report.
- **Accessibility / i18n**: AR + EN, RTL, mobile checked.
- **Docs**: README run steps work on a clean machine; known limitations listed.

## Outputs (`docs/06-release/`)
| File | Content |
|---|---|
| `release-notes-REL-1.md` | Version, date, Features shipped (F-xx with FR list), fixed bugs, known limitations |
| `run-guide.md` | Prerequisites, install, configure, run, default accounts, troubleshooting |
| builds | Frontend build + backend build (paths stated in release notes) |

## Procedure
1. Run checklist; any failure → back to the owning phase.
2. Build FE and BE using the tech spec commands; run the built app once from scratch (`run` skill).
3. Write release notes from `traceability-matrix.md` (F → status).
4. Commit, tag `v1.0.0` (REL-1), push to GitHub (ask the user first).
5. Gate G6 in `ai-log.md`; prepare the short final report from `ai-log.md`.
