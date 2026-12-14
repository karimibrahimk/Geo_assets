import { assetSearchKey, fold } from '../../common/fold.ts';
import { rules } from '../../common/rules.ts';
import { checkText, lengthOf, normaliseName, type FieldIssue } from '../../common/user-rules.ts';
import { nextAssetNumber } from '../db/asset-numbers.ts';
import { isUniqueViolation } from '../db/constraints.ts';
import { inTransaction, type Db } from '../db/database.ts';
import { DomainError, ErrorCodes } from '../errors/problems.ts';
import type { ImageChange, StoredImage } from '../images/images.ts';
import { riyadhDate, type Clock } from './clock.ts';
import type { KsaBorder } from './ksa-border.ts';
import { boundingBox, haversineMetres, NEARBY_METRES, roundedMetres } from './nearby.ts';

/**
 * Asset rules (F-02, F-04: BR-06…BR-13, BR-17, BR-19). Validation order of P-02; the number and the registration date
 * are set here and are never part of a request (BR-06, BR-07). Archived assets are excluded everywhere by `ACTIVE`.
 */
export const STATUSES = ['GOOD', 'MAINT', 'OUT'] as const;
export type Status = (typeof STATUSES)[number];
/** The one shared condition for "not archived" (BR-12). */
export const ACTIVE = 'a.Archived = 0';
export const PAGE_SIZE = 50;

export interface AssetDto {
  id: number;
  number: string;
  name: string;
  categoryId: number;
  categoryNameAr: string;
  categoryNameEn: string;
  status: Status;
  lat: number;
  lng: number;
  notes: string | null;
  image: string | null;
  registeredOn: string;
  version: number;
}

interface AssetRow {
  Id: number;
  Number: string;
  Name: string;
  CategoryId: number;
  NameAr: string;
  NameEn: string;
  Status: Status;
  Lat: number;
  Lng: number;
  Notes: string | null;
  ImageFile: string | null;
  RegisteredOn: string;
  Version: number;
}

const SELECT = `SELECT a.Id, a.Number, a.Name, a.CategoryId, c.NameAr, c.NameEn, a.Status, a.Lat, a.Lng, a.Notes, a.ImageFile,
                       a.RegisteredOn, a.Version
                  FROM Assets a JOIN Categories c ON c.Id = a.CategoryId`;

const toDto = (r: AssetRow): AssetDto => ({
  id: r.Id,
  number: r.Number,
  name: r.Name,
  categoryId: r.CategoryId,
  categoryNameAr: r.NameAr,
  categoryNameEn: r.NameEn,
  status: r.Status,
  lat: r.Lat,
  lng: r.Lng,
  notes: r.Notes,
  image: r.ImageFile ? `/api/images/${r.ImageFile}` : null,
  registeredOn: r.RegisteredOn,
  version: r.Version,
});

/** ADR-0018: coordinates are rounded to 7 decimals (about 1 cm) before any check and before saving. */
const round7 = (n: number): number => Math.round(n * 1e7) / 1e7;

export interface AssetInput {
  name?: unknown;
  categoryId?: unknown;
  status?: unknown;
  lat?: unknown;
  lng?: unknown;
  notes?: unknown;
  version?: unknown;
  createRequestId?: unknown;
}

interface Clean {
  name: string;
  categoryId: number;
  status: Status;
  lat: number;
  lng: number;
  notes: string | null;
}

/** P-02 for an asset: trim the name, required, length, format; then the category, the status and the location (BR-11). */
function clean(db: Db, border: KsaBorder, input: AssetInput): Clean {
  const issues: FieldIssue[] = [];
  const name = normaliseName(input.name);
  const nameIssue = checkText('name', name, rules.assetName, true);
  if (nameIssue) issues.push(nameIssue);

  let categoryId = 0;
  if (input.categoryId === undefined || input.categoryId === null || input.categoryId === '') issues.push({ field: 'categoryId', code: 'REQUIRED' });
  else if (typeof input.categoryId !== 'number' || !db.prepare('SELECT 1 FROM Categories WHERE Id = ?').get(input.categoryId)) issues.push({ field: 'categoryId', code: 'INVALID_CATEGORY' });
  else categoryId = input.categoryId;

  if (input.status === undefined || input.status === null || input.status === '') issues.push({ field: 'status', code: 'REQUIRED' });
  else if (!STATUSES.includes(input.status as Status)) issues.push({ field: 'status', code: 'INVALID_STATUS' });

  // Notes are not trimmed (BR-17); 0–1,000 characters.
  let notes: string | null = null;
  if (input.notes !== undefined && input.notes !== null && input.notes !== '') {
    if (typeof input.notes !== 'string') issues.push({ field: 'notes', code: 'FORMAT' });
    else if (lengthOf(input.notes) > rules.notes.max) issues.push({ field: 'notes', code: 'TOO_LONG', params: { min: rules.notes.min, max: rules.notes.max } });
    else notes = input.notes;
  }

  let lat = 0;
  let lng = 0;
  const lat0 = input.lat;
  const lng0 = input.lng;
  if (lat0 === undefined || lat0 === null || lng0 === undefined || lng0 === null) issues.push({ field: 'location', code: 'REQUIRED' });
  else if (typeof lat0 !== 'number' || typeof lng0 !== 'number' || !Number.isFinite(lat0) || !Number.isFinite(lng0) || Math.abs(lat0) > 90 || Math.abs(lng0) > 180) {
    issues.push({ field: 'location', code: 'FORMAT' });
  } else {
    lat = round7(lat0);
    lng = round7(lng0);
    if (!border.contains(lat, lng)) issues.push({ field: 'location', code: 'OUTSIDE_KSA' });
  }

  if (issues.length > 0) throw new DomainError(400, ErrorCodes.Validation, issues);
  return { name, categoryId, status: input.status as Status, lat, lng, notes };
}

const versionOf = (value: unknown): number => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) throw new DomainError(400, ErrorCodes.Validation, [{ field: 'version', code: 'REQUIRED' }]);
  return value;
};

export function getAsset(db: Db, id: number): AssetDto {
  const row = db.prepare(`${SELECT} WHERE a.Id = ? AND ${ACTIVE}`).get(id) as unknown as AssetRow | undefined;
  if (!row) throw new DomainError(404, ErrorCodes.NotFound);
  return toDto(row);
}

/** P-06: number and Riyadh date are set inside the insert transaction; a repeated `createRequestId` returns the first asset (P-09). */
export function createAsset(db: Db, clock: Clock, border: KsaBorder, input: AssetInput, image?: StoredImage): { asset: AssetDto; created: boolean } {
  const data = clean(db, border, input);
  const requestId = typeof input.createRequestId === 'string' && input.createRequestId.length > 0 && input.createRequestId.length <= 64 ? input.createRequestId : null;
  const now = clock.now();
  try {
    return inTransaction(db, () => {
      if (requestId) {
        const existing = db.prepare('SELECT Id FROM Assets WHERE CreateRequestId = ?').get(requestId) as { Id: number } | undefined;
        if (existing) return { asset: toDto(db.prepare(`${SELECT} WHERE a.Id = ?`).get(existing.Id) as unknown as AssetRow), created: false };
      }
      const number = nextAssetNumber(db);
      const row = db
        .prepare(
          `INSERT INTO Assets (Number, Name, CategoryId, Status, Lat, Lng, Notes, ImageFile, ImageType, ImageBytes, RegisteredOn, Archived, SearchKey, CreateRequestId, CreatedAt, UpdatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?) RETURNING Id`,
        )
        .get(number, data.name, data.categoryId, data.status, data.lat, data.lng, data.notes, image?.file ?? null, image?.type ?? null, image?.bytes ?? null, riyadhDate(now), assetSearchKey(number, data.name), requestId, now.toISOString(), now.toISOString()) as { Id: number };
      return { asset: toDto(db.prepare(`${SELECT} WHERE a.Id = ?`).get(row.Id) as unknown as AssetRow), created: true };
    });
  } catch (error) {
    if (isUniqueViolation(error) && requestId) {
      const existing = db.prepare('SELECT Id FROM Assets WHERE CreateRequestId = ?').get(requestId) as { Id: number } | undefined;
      if (existing) return { asset: toDto(db.prepare(`${SELECT} WHERE a.Id = ?`).get(existing.Id) as unknown as AssetRow), created: false };
    }
    throw error;
  }
}

/**
 * FR-011 / FR-015: same validation as create; number and date are not in the request; `SearchKey` is recomputed;
 * version-checked (P-04). `image` puts a new image or removes the current one (P-07 step 6). Returns the file that
 * is no longer referenced, so the caller deletes it after the commit (step 7).
 */
export function updateAssetWithImage(db: Db, clock: Clock, border: KsaBorder, id: number, input: AssetInput, image?: ImageChange): { asset: AssetDto; replacedFile: string | null } {
  const data = clean(db, border, input);
  const version = versionOf(input.version);
  return inTransaction(db, () => {
    const current = db.prepare('SELECT Number, Version, ImageFile FROM Assets WHERE Id = ? AND Archived = 0').get(id) as { Number: string; Version: number; ImageFile: string | null } | undefined;
    if (!current) throw new DomainError(404, ErrorCodes.NotFound);
    if (current.Version !== version) throw new DomainError(409, ErrorCodes.Stale);
    const touched = image !== undefined;
    const next = image && 'set' in image ? image.set : null;
    db.prepare(
      `UPDATE Assets SET Name = ?, CategoryId = ?, Status = ?, Lat = ?, Lng = ?, Notes = ?, SearchKey = ?, UpdatedAt = ?, Version = Version + 1,
              ImageFile = CASE WHEN ? THEN ? ELSE ImageFile END, ImageType = CASE WHEN ? THEN ? ELSE ImageType END, ImageBytes = CASE WHEN ? THEN ? ELSE ImageBytes END
        WHERE Id = ?`,
    ).run(data.name, data.categoryId, data.status, data.lat, data.lng, data.notes, assetSearchKey(current.Number, data.name), clock.now().toISOString(), touched ? 1 : 0, next?.file ?? null, touched ? 1 : 0, next?.type ?? null, touched ? 1 : 0, next?.bytes ?? null, id);
    return { asset: toDto(db.prepare(`${SELECT} WHERE a.Id = ?`).get(id) as unknown as AssetRow), replacedFile: touched ? current.ImageFile : null };
  });
}

export const updateAsset = (db: Db, clock: Clock, border: KsaBorder, id: number, input: AssetInput): AssetDto => updateAssetWithImage(db, clock, border, id, input).asset;

/** FR-012 / BR-12: "delete" archives. The row, the number and the image file stay. */
export function archiveAsset(db: Db, clock: Clock, id: number, input: { version?: unknown }): void {
  const version = versionOf(input.version);
  inTransaction(db, () => {
    const current = db.prepare('SELECT Version FROM Assets WHERE Id = ? AND Archived = 0').get(id) as { Version: number } | undefined;
    if (!current) throw new DomainError(404, ErrorCodes.NotFound);
    if (current.Version !== version) throw new DomainError(409, ErrorCodes.Stale);
    db.prepare('UPDATE Assets SET Archived = 1, UpdatedAt = ?, Version = Version + 1 WHERE Id = ?').run(clock.now().toISOString(), id);
  });
}

export interface NearbyMatch {
  id: number;
  number: string;
  name: string;
  distance: number;
}

/** FR-035: active assets of the same category within 10.0 m of the point, never the asset itself. */
export function nearbyCheck(db: Db, input: { lat?: unknown; lng?: unknown; categoryId?: unknown; excludeId?: unknown }): NearbyMatch[] {
  const { lat, lng, categoryId, excludeId } = input;
  if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    throw new DomainError(400, ErrorCodes.Validation, [{ field: 'location', code: 'FORMAT' }]);
  }
  if (typeof categoryId !== 'number' || !Number.isInteger(categoryId)) throw new DomainError(400, ErrorCodes.Validation, [{ field: 'categoryId', code: 'REQUIRED' }]);
  const point = { lat: round7(lat), lng: round7(lng) };
  const box = boundingBox(point.lat, point.lng);
  const rows = db
    .prepare(
      `SELECT a.Id, a.Number, a.Name, a.Lat, a.Lng FROM Assets a
        WHERE ${ACTIVE} AND a.CategoryId = ? AND a.Id <> ? AND a.Lat BETWEEN ? AND ? AND a.Lng BETWEEN ? AND ?`,
    )
    .all(categoryId, typeof excludeId === 'number' ? excludeId : -1, box.minLat, box.maxLat, box.minLng, box.maxLng) as { Id: number; Number: string; Name: string; Lat: number; Lng: number }[];
  return rows
    .map((r) => ({ id: r.Id, number: r.Number, name: r.Name, distance: roundedMetres(haversineMetres(point.lat, point.lng, r.Lat, r.Lng)) }))
    .filter((m) => m.distance <= NEARBY_METRES)
    .sort((a, b) => a.distance - b.distance || a.number.localeCompare(b.number));
}

// ---- Search and filters (F-04, FR-034, P-10) ----

export interface AssetQuery {
  q?: string;
  cat?: string;
  st?: string;
  from?: string;
  to?: string;
  page?: string;
}

export interface AssetList {
  rows: Pick<AssetDto, 'id' | 'number' | 'name' | 'categoryId' | 'categoryNameAr' | 'categoryNameEn' | 'status' | 'registeredOn'>[];
  total: number;
  /** `[id, lng, lat, status]` for every match: the map draws these (P-10). */
  points: [number, number, number, Status][];
  /** Counts per status over the other filters (not the status filter), so the tiles can toggle it. */
  byStatus: Record<Status, number>;
  page: number;
  pageSize: number;
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** One WHERE for list, map and tiles. An invalid value is a 400 with its field (the UI never sends one: P-10). */
function filterSql(raw: AssetQuery, withStatus: boolean): { where: string; args: (string | number)[] } {
  const parts = [ACTIVE];
  const args: (string | number)[] = [];
  const issues: FieldIssue[] = [];
  // A repeated parameter (?q=a&q=b) arrives as an array: that is a bad value (400), never a crash.
  const query: AssetQuery = {};
  for (const key of ['q', 'cat', 'st', 'from', 'to', 'page'] as const) {
    const value: unknown = raw[key];
    if (value === undefined) continue;
    if (typeof value === 'string') query[key] = value;
    else issues.push({ field: key, code: 'FORMAT' });
  }
  if (query.q !== undefined && query.q.trim() !== '') {
    parts.push("a.SearchKey LIKE ? ESCAPE '\\'");
    args.push(`%${fold(query.q.trim()).replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  }
  if (query.cat !== undefined && query.cat !== '') {
    const cat = Number(query.cat);
    if (!Number.isSafeInteger(cat)) issues.push({ field: 'cat', code: 'FORMAT' });
    else {
      parts.push('a.CategoryId = ?');
      args.push(cat);
    }
  }
  if (withStatus && query.st !== undefined && query.st !== '') {
    if (!STATUSES.includes(query.st as Status)) issues.push({ field: 'st', code: 'INVALID_STATUS' });
    else {
      parts.push('a.Status = ?');
      args.push(query.st);
    }
  }
  for (const [key, op] of [['from', '>='], ['to', '<=']] as const) {
    const value = query[key];
    if (value === undefined || value === '') continue;
    if (!ISO_DATE.test(value) || Number.isNaN(Date.parse(value))) issues.push({ field: key, code: 'FORMAT' });
    else {
      parts.push(`a.RegisteredOn ${op} ?`);
      args.push(value);
    }
  }
  if (query.from && query.to && ISO_DATE.test(query.from) && ISO_DATE.test(query.to) && query.from > query.to) issues.push({ field: 'from', code: 'RANGE' });
  if (issues.length > 0) throw new DomainError(400, ErrorCodes.Validation, issues);
  return { where: parts.join(' AND '), args };
}

export function listAssets(db: Db, query: AssetQuery): AssetList {
  const all = filterSql(query, true);
  const others = filterSql(query, false);
  const total = (db.prepare(`SELECT COUNT(*) AS n FROM Assets a WHERE ${all.where}`).get(...all.args) as { n: number }).n;
  // A page past the last one (assets archived since the address was saved) answers the last page, never an empty screen.
  const requested = Math.max(1, Math.floor(Number(typeof query.page === 'string' ? query.page : 1)) || 1);
  const page = Math.min(requested, Math.max(1, Math.ceil(total / PAGE_SIZE)));
  const rows = db
    .prepare(`${SELECT} WHERE ${all.where} ORDER BY a.Number LIMIT ? OFFSET ?`)
    .all(...all.args, PAGE_SIZE, (page - 1) * PAGE_SIZE) as unknown as AssetRow[];
  const pointRows = db.prepare(`SELECT a.Id, a.Lng, a.Lat, a.Status FROM Assets a WHERE ${all.where} ORDER BY a.Id`).all(...all.args) as { Id: number; Lng: number; Lat: number; Status: Status }[];
  const counts = db.prepare(`SELECT a.Status, COUNT(*) AS n FROM Assets a WHERE ${others.where} GROUP BY a.Status`).all(...others.args) as { Status: Status; n: number }[];
  const byStatus: Record<Status, number> = { GOOD: 0, MAINT: 0, OUT: 0 };
  for (const c of counts) byStatus[c.Status] = c.n;

  return {
    rows: rows.map((r) => {
      const d = toDto(r);
      return { id: d.id, number: d.number, name: d.name, categoryId: d.categoryId, categoryNameAr: d.categoryNameAr, categoryNameEn: d.categoryNameEn, status: d.status, registeredOn: d.registeredOn };
    }),
    total,
    points: pointRows.map((p) => [p.Id, p.Lng, p.Lat, p.Status]),
    byStatus,
    page,
    pageSize: PAGE_SIZE,
  };
}
