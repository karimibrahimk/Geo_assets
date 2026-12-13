# 0009. Images: files on disk, content-checked on the server

Status: proposed (G3)      Date: 2026-12-13      Related: FR-015, BR-10, NFR-004, DEC-06

## Context
One optional image per asset, JPG or PNG, ≤ 5 MB; a file renamed to `.jpg` that is not an image must be refused
(FR-015 AC2); replace / remove on edit, previous image kept if the replacement is refused (AC4).

## Considered options
| Option | Pros | Cons | Cost | Effort |
|---|---|---|---|---|
| **A. Files in `data/images/` with random names; DB keeps name, type, size** | DB stays small (worst case 50,000 × 5 MB is disk, not DB); simple serving with caching | Two things to back up (the `data` folder holds both) | Free | Low |
| B. BLOB in SQLite | One file | DB grows to many GB; slower backups and queries | Free | Low |
| C. Object storage (S3 / Azure Blob) | Scales | External paid service + account (DEC-19, NFR-010) | Paid | Medium |

Validation: size limit enforced while streaming the upload (stops at 5 MB + 1 byte); type decided by the **file
signature** (JPEG `FF D8 FF`, PNG `89 50 4E 47 0D 0A 1A 0A`), not by name or browser-sent type; then the image header is
parsed (width/height) to reject truncated / fake files. Images are served only to signed-in users.

## Decision + why
**A.** Smallest option meeting FR-015 and the volumes; no external service.

## Consequences
- Replace = write the new file, switch the DB reference in a transaction, then delete the old file; a refused upload
  never touches the existing image (AC4).
- Photos may carry EXIF data (e.g. GPS). Stored as uploaded in v1; stripping EXIF is listed as an open question for
  the BO (privacy, not required by the spec).
