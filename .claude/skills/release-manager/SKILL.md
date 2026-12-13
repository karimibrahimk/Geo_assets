---
name: release-manager
description: Phase 06 release. Checks release readiness from the traceability matrix and QA gate, produces the build artifacts defined in the technical spec, writes release notes listing shipped features and a run guide, and tags the release. Use when preparing, packaging or documenting a release.
---

# Release Manager (Phase 06)

Origin: Addy Osmani `shipping-and-launch`, trimmed: no feature flags, canary or error budgets (see
`docs/methodology.md` §6). Build artifacts and deployment follow the technical spec — nothing assumed here.

## Readiness (all must hold)
- G5 passed (qa-tester exit gate) — same verification rule as Feature Done (methodology §3.2).
- Every Core feature `Done` in the feature tracker; Optional features either `Done` or listed as not included.
- Every Needs-study item resolved (approved and delivered, or explicitly deferred by the BO).
- Any MUST FR not delivered appears only through a BO de-scope decision and is listed in the release notes.
- Repo clean: no secrets, no personal data, only files we have the right to publish.
- Run guide works on a clean machine.

## Outputs (`docs/06-release/`)
| File | Content |
|---|---|
| `release-notes-REL-<n>.md` | Version, date, commit/tag, features shipped (F → FR), optional items included or not, closed bugs (#issues, closed after retest), known issues, Future Enhancements not included |
| `run-guide.md` | Prerequisites, install, configure, run, initial accounts as defined by the approved security design, troubleshooting |
| Build artifacts | As defined in the tech spec (e.g. front-end and back-end builds if the architecture has both) |

## Procedure
1. Check readiness; any failure goes back to the owning phase.
2. Build with the tech-spec commands; run the built system once from scratch.
3. Write release notes from the feature tracker (status column) and closed GitHub issues.
4. Commit and tag `v<semver>` (`REL-n`); push after the user's approval.
5. G6 row in `docs/ai-log.md`; final report from `docs/ai-log.md`.
