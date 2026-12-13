# Readiness Report — Gate G3 (end of Engineering Planning)

| | |
|---|---|
| Date | 2026-12-13 |
| Skill | `readiness-check` |
| Inputs | approved-business-spec v1.2 · design v1.0.1 + design-verification.md · technical-spec v0.1 · ADR-0001…0015 · tasks v0.1 · traceability matrix |
| **Verdict** | **PASS** — ready for the manager's Engineering Planning review. Two ADRs and two questions wait for BO decisions; none blocks the core plan (each blocks only its own optional task or one shared rule) |

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Every brief statement covered by an F/FR | PASS | Spec coverage table (G1, unchanged) |
| 2 | Every BR tested by at least one AC | PASS | Spec §8 (19 / 19) |
| 3 | Nothing OPEN in the signed spec; needs-study items have a proposed ADR sent to the BO | PASS | NFR-012 → ADR-0010 (proposed), sent with the G3 review. New questions Q-32 / Q-33 clarify existing rules; until answered the approved text applies (BR-17: stored as entered; images stored as uploaded) |
| 4 | Every user-facing FR on a screen; others `n/a` with verification | PASS | screens.md §3; design-verification: 108 covered, 9 server-only with API tests, FR-051 AC1 → T-27, FR-032 AC2 gap fixed in the prototype + T-13 / T-17 |
| 5 | Every FR / NFR covered by an ADR or a named component | PASS | Matrix §B / §C ADR column; technical-spec §2 component table |
| 6 | Every MUST FR and every BR covered by at least one task | PASS | Script check: 37 / 37 FRs, 19 / 19 BRs, 15 / 15 NFRs, every AC referenced by a task |
| 7 | Every task links F, FR, AC (or NFR + ADR for non-functional tasks) and has a verification | PASS | 38 / 38 tasks have a verification; 7 non-functional tasks (T-01, T-31, T-32, T-34, T-35, T-37, T-38) link their NFR + ADR. The check's wording was widened to say this explicitly (skill retro, ai-log) |
| 8 | Every ADR lists considered options with cost | PASS | 15 / 15 ADRs (all `proposed` until G3) |
| 9 | Tech spec sections that apply are filled, no TODO | PASS | technical-spec §1–14; no TODO / TBD |

## Waiting for decisions (do not block the start of implementation)
| Item | Decision | If not approved |
|---|---|---|
| ADR-0005 | Satellite basemap through a free ArcGIS Location Platform account (cost only above 2,000,000 tiles / month) | Streets is the default; satellite hidden; T-38 dropped |
| ADR-0010 | Concurrent-edit rule (NFR-012) | Another option per the BO → new ADR; T-37 changes |
| Q-32 | Trim surrounding spaces in names? | Text stored exactly as entered (current BR-17) |
| Q-33 | Remove hidden photo data (EXIF)? | Image stored as uploaded |
| R-1 | Apple device for the final Safari run (Phase 05) | Safari engine (WebKit) only, stated as a limit in the test report |

## Next step
Stop for the manager review (DEC-43: no implementation before explicit approval).
