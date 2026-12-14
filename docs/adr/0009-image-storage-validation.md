# 0009. Images: files on disk, content-checked, hidden data removed, kept consistent with the database

Status: **accepted 2026-12-14 (G3, DEC-53)**. History: proposed (G3). Revised 2026-12-14 (review 2): EXIF removal (DEC-50), file ↔ database consistency and concurrency (DEC-52 item 7), C# library choice.
Date: 2026-12-13
Related: FR-015, BR-10, NFR-004, NFR-012, DEC-06, DEC-48, DEC-50

## Context
- Each asset has one optional image: JPG or PNG, at most 5 MB = **5,242,880 bytes**.
- A file renamed to `.jpg` that is not really an image is refused (FR-015 AC2).
- On edit, the image can be replaced or removed. If a replacement is refused, the previous image stays (AC4).
- Hidden data (location, device) is removed; orientation and adequate quality are kept (BR-10, DEC-50).
- Two places hold an image's state: the file and the database row. They must never disagree in a way the user can see. A failure in either one must leave the last good state (DEC-52 item 7).

## Considered options
**Storage**

| Option | Pros | Cons | Cost | Effort |
|---|---|---|---|---|
| **A. Files in `DATA_DIR/images/` with random names. The database keeps the name, type and size** | The database stays small: the worst case, 50,000 × 5 MB, lands on disk, not in the database. Simple serving | Two things to keep consistent (the steps below) | Free | Low |
| B. `varbinary(max)` in SQL Server | One transaction covers everything | The database grows to many GB (Express limit 50 GB). Slower backups | Free | Low |
| C. Object storage (S3 / Azure Blob) | Scales | External service and account (DEC-19, NFR-010) | Paid | Medium |

**Image library** (licences checked 2026-12-14)

| Option | Licence | Removes metadata | Auto-orient | Notes |
|---|---|---|---|---|
| **Magick.NET-Q8-AnyCPU** | Apache-2.0 (it bundles ImageMagick, under the ImageMagick licence, Apache-style) | `Strip()` | `AutoOrient()` | One call each. Native binaries are bundled for Windows, Linux and macOS |
| SkiaSharp | MIT | Re-encoding writes no EXIF | By hand, from `SKCodec.EncodedOrigin` | More code for orientation |
| SixLabors.ImageSharp | **Six Labors Split License** (not plain open source) | Yes | Yes | Rejected for the licence |

## Decision + why
**Storage A + Magick.NET.** This is the smallest option that meets FR-015, BR-10 and the volumes.

**Processing pipeline** (server; tech spec P-07):
1. **Size.** Stream the upload to a temporary file. Stop at 5,242,880 + 1 bytes → `413 IMAGE_TOO_LARGE`.
2. **Type.** Decide the type from the **file signature**: JPEG `FF D8 FF`, PNG `89 50 4E 47 0D 0A 1A 0A`. Not from the name or the browser-sent type. Otherwise `415 IMAGE_TYPE`.
3. **Decode.** Decode with Magick.NET. A broken or fake file, or one over the decode limit, is refused with `415 IMAGE_TYPE`.
   - Decode limit: width × height ≤ 50 megapixels. This is an engineering guard against decompression bombs; normal phone photos are 12–50 MP. The exact value is confirmed with real photos in T-21.
4. **Clean.** `AutoOrient()`, then `Strip()`. This removes EXIF, GPS, device data and comments, and keeps the image the right way up (DEC-50).
5. **Re-encode** in the same format:
   - JPEG at quality 90 (visually lossless);
   - PNG lossless.
   - Saved as `images/{random 128-bit}.{jpg|png}`, written to a temporary file and then renamed in the same folder (atomic).

## Consistency between the file and the database (DEC-52 item 7)

| Step | On failure |
|---|---|
| 1. Process the new file fully (steps 1–5 above) **before** touching the database | Delete the temporary file. Database untouched. The old image stays (FR-015 AC4) |
| 2. Database transaction: `UPDATE Assets SET ImageFile=@new, …, Version=Version+1 WHERE Id=@id AND Version=@v` (P-04) | 0 rows (stale version) or any database error → roll back, **delete the new file**, return 409 / 500. The old image stays |
| 3. After commit: delete the **old** file | If the delete fails, it is logged. The file becomes an orphan and is removed by the sweeper (below). The user sees the new image either way |
| Remove image: database update first (`ImageFile = NULL`, version check), then delete the file | Same rules |

**Rules that follow from the table:**
- **Concurrency.** Two Admins replacing the same image at the same time: the asset version check refuses the second one (DEC-48). Its new file is deleted. No file and no row is lost silently.
- **Orphan sweeper.** It runs at start-up and once a day. It deletes files in `images/` that no row references and that are older than 1 hour. The 1-hour age keeps it away from uploads in progress.
- **Missing file.** A row points to a file that is gone, for example after a manual deletion. `GET /api/images/{name}` returns 404 and logs an error. The UI shows "image unavailable" instead of a broken image.

## Consequences
- Backup = the database + `DATA_DIR/images/`, taken together. The run guide says so.
- Images are served only to signed-in users, with `Cache-Control: private`.
- Re-encoding may make a file slightly bigger or smaller. The 5 MB limit applies to the upload, as BR-10 states.
