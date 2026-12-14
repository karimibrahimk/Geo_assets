import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { readdir, rename, stat, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { rules } from '../../common/rules.ts';
import type { Db } from '../db/database.ts';
import { DomainError, ErrorCodes } from '../errors/problems.ts';

/**
 * Asset images (F-02, FR-015, BR-10, ADR-0009, P-07). The file is checked by its signature, decoded, turned the right
 * way up and stripped of hidden data (location, device, comments), then written under a random name. Files live in
 * `DATA_DIR/images/`; the database keeps the name, the type and the size.
 */
export const MAX_IMAGE_BYTES = rules.image.maxBytes;
/** Decode guard against decompression bombs (ADR-0009 step 3): width × height. */
export const MAX_IMAGE_PIXELS = 50_000_000;
const JPEG_QUALITY = 90;
/** The sweeper never touches a file younger than this: an upload may still be waiting for its database row. */
const SWEEP_AGE_MS = 60 * 60 * 1000;

export type ImageType = 'jpg' | 'png';

export interface StoredImage {
  file: string;
  type: ImageType;
  bytes: number;
}

/** What a save does to the image: nothing (undefined), put a new one, or take the current one away. */
export type ImageChange = { set: StoredImage } | { remove: true };

export const MIME: Record<ImageType, string> = { jpg: 'image/jpeg', png: 'image/png' };
/** The only shape of a stored name: 128 random bits and the type. Anything else is not served (no path tricks). */
export const IMAGE_FILE = /^[0-9a-f]{32}\.(jpg|png)$/;

export const imageDir = (dataDir: string): string => join(dataDir, 'images');
export const ensureImageDir = (dataDir: string): void => void mkdirSync(imageDir(dataDir), { recursive: true });

/** The type from the first bytes, never from the file name or the browser's claim (ADR-0009 step 2). */
export function sniff(bytes: Buffer): ImageType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  return null;
}

const notAnImage = (): DomainError => new DomainError(415, ErrorCodes.ImageType);

/**
 * Steps 1–5 of P-07 for one upload that is already in memory (the multipart limit stops it at 5 MB + 1 byte before this):
 * signature, decode, auto-orient, strip, re-encode, temporary file, rename. Nothing here touches the database.
 */
export async function processImage(dataDir: string, upload: Buffer): Promise<StoredImage> {
  if (upload.length > MAX_IMAGE_BYTES) throw new DomainError(413, ErrorCodes.ImageTooLarge);
  const type = sniff(upload);
  if (!type) throw notAnImage();

  let output: Buffer;
  try {
    // `rotate()` with no angle applies the EXIF orientation to the pixels. Output carries no metadata unless asked for.
    const pipeline = sharp(upload, { limitInputPixels: MAX_IMAGE_PIXELS, failOn: 'error' }).rotate();
    output = await (type === 'jpg' ? pipeline.jpeg({ quality: JPEG_QUALITY }) : pipeline.png()).toBuffer();
  } catch {
    // A broken file, a fake one with a good signature, or one over the decode limit.
    throw notAnImage();
  }

  const file = `${randomBytes(16).toString('hex')}.${type}`;
  const target = join(imageDir(dataDir), file);
  const temp = `${target}.tmp`;
  try {
    await writeFile(temp, output, { flag: 'wx' });
    await rename(temp, target);
  } catch (error) {
    await unlink(temp).catch(() => undefined);
    throw error;
  }
  return { file, type, bytes: output.length };
}

/** Best effort: a file that cannot be deleted becomes an orphan for the sweeper. Returns whether it is gone. */
export async function removeImageFile(dataDir: string, file: string | null | undefined): Promise<boolean> {
  if (!file || !IMAGE_FILE.test(file)) return true;
  try {
    await unlink(join(imageDir(dataDir), file));
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'ENOENT';
  }
}

/**
 * The orphan sweeper (ADR-0009): deletes files that no row references and that are older than one hour, plus leftover
 * `.tmp` files of the same age. Returns the names removed.
 */
export async function sweepImages(db: Db, dataDir: string, now: Date): Promise<string[]> {
  // Read the references first and synchronously: the database may be closed by the time the folder listing answers.
  const used = new Set((db.prepare('SELECT ImageFile FROM Assets WHERE ImageFile IS NOT NULL').all() as { ImageFile: string }[]).map((r) => r.ImageFile));
  const dir = imageDir(dataDir);
  let names: string[];
  try {
    names = await readdir(dir);
  } catch {
    return [];
  }
  const removed: string[] = [];
  for (const name of names) {
    if (used.has(name)) continue;
    try {
      const info = await stat(join(dir, name));
      if (!info.isFile() || now.getTime() - info.mtimeMs < SWEEP_AGE_MS) continue;
      await unlink(join(dir, name));
      removed.push(name);
    } catch {
      // Gone already or locked: the next run tries again.
    }
  }
  return removed;
}
