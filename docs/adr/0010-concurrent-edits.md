# 0010. Concurrent edits: optimistic version check (NFR-012 — needs study)

Status: **accepted 2026-12-14 (G3, DEC-53)**. History: **option B approved by the BO (DEC-48, 2026-12-14)**; NFR-012 is Core with AC1–AC4 (spec v1.3); implemented by T-37 (now core) following tech spec P-04      Date: 2026-12-13      Related: NFR-012, FR-011, FR-005, FR-022, DEC-28

## Context
DEC-28: no user's change may be lost silently because another user saved on stale data; the mechanism is not yet
an approved requirement — study alternatives, cost and recommendation, then the BO decides. Who can edit the same
record: two Admins editing the same asset, category or user.

## Considered options
| Option | How it behaves for the user | Pros | Cons | Cost | Effort |
|---|---|---|---|---|---|
| A. Last save wins | The second save silently overwrites the first | Nothing to build | **Breaks DEC-28** | 0 | 0 |
| **B. Optimistic version check** | Each record has a version number. Saving sends the version that was opened. If someone saved in between, the save is refused: "This record was changed by another user at hh:mm. Your changes were not saved." The form keeps the user's input and shows the current values, so they can re-apply and save | Simple, no locks, nothing lost silently; standard pattern | The second user redoes their change (rare with few Admins) | 0 | S (~1–2 h for asset, category, user) |
| C. B + field-level merge | Non-conflicting fields merged automatically; only the same field conflicts | Fewer redo cases | More rules to define and test; surprising merges | 0 | M–L |
| D. Edit lock ("being edited by X") | Others cannot open the form while locked | Conflicts prevented | Stale locks (closed tabs), unlock rules, extra screens | 0 | M |

## Recommendation
**B.** It meets DEC-28 exactly with the least behaviour and effort. If approved, it becomes a requirement with AC,
for example:
- AC1 Given two Admins opened the same asset, When the first saves and the second then saves, Then the second save is
  refused with a message naming that the record changed, and nothing of the first save is lost.
- AC2 Given the refusal, Then the second Admin's input stays in the form and the current values are shown.
- AC3 Given the same case for a category rename or a user edit, Then the same rule applies.
Deletion (archive) of an asset that another Admin is editing: the later save is refused the same way.

## Consequences (B approved)
- `Version int NOT NULL` on Users, Categories, Assets, configured in EF Core as a concurrency token; every update and
  the archive are one statement `UPDATE … SET …, Version = Version + 1 WHERE Id = @id AND Version = @v` (atomic — the
  check and the write cannot be split, DEC-48). 0 rows → `DbUpdateConcurrencyException` → `409 STALE` with the current
  record; the form keeps the input and offers "View latest" and retry (tech spec P-04).
- An `int` token (not SQL Server `rowversion`) keeps the schema portable (ADR-0017).
- Tests: two sessions on the same record for asset, category and user (edit vs edit, edit vs archive, image replace
  vs edit); exactly one save wins, the other gets 409, nothing of the first is lost (NFR-012 AC1–AC4).
