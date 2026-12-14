import { checkCategoryName, normaliseName, type FieldIssue } from '../../common/user-rules.ts';
import { isForeignKeyViolation, isUniqueViolation } from '../db/constraints.ts';
import { inTransaction, type Db } from '../db/database.ts';
import { DomainError, ErrorCodes } from '../errors/problems.ts';
import type { Clock } from './clock.ts';

/**
 * Category rules (F-03, BR-14, BR-15, BR-17, BR-19). Arabic name: exact text (binary index, أ ≠ ا). English name:
 * unique ignoring letter case through `NameEnKey`. Search tolerance does not apply here (BR-14).
 */
export interface CategoryDto {
  id: number;
  nameAr: string;
  nameEn: string;
  /** Active assets only (SCR-08 column). */
  activeAssets: number;
  version: number;
}

interface CategoryRow {
  Id: number;
  NameAr: string;
  NameEn: string;
  Version: number;
}

const dto = (row: CategoryRow, activeAssets = 0): CategoryDto => ({ id: row.Id, nameAr: row.NameAr, nameEn: row.NameEn, activeAssets, version: row.Version });

export function listCategories(db: Db): CategoryDto[] {
  const rows = db
    .prepare(
      `SELECT c.Id, c.NameAr, c.NameEn, c.Version,
              (SELECT COUNT(*) FROM Assets a WHERE a.CategoryId = c.Id AND a.Archived = 0) AS Active
         FROM Categories c ORDER BY c.NameEn COLLATE NOCASE, c.Id`,
    )
    .all() as unknown as (CategoryRow & { Active: number })[];
  return rows.map((r) => dto(r, r.Active));
}

const duplicate = (field: string): DomainError => new DomainError(409, ErrorCodes.Duplicate, [{ field, code: ErrorCodes.Duplicate }]);

/** P-02 then P-03: trim, required, length; the unique indexes are the last guard. */
function normalise(input: { nameAr?: unknown; nameEn?: unknown }): { nameAr: string; nameEn: string } {
  const nameAr = normaliseName(input.nameAr);
  const nameEn = normaliseName(input.nameEn);
  const issues = [checkCategoryName('nameAr', nameAr), checkCategoryName('nameEn', nameEn)].filter((i): i is FieldIssue => i !== undefined);
  if (issues.length > 0) throw new DomainError(400, ErrorCodes.Validation, issues);
  return { nameAr, nameEn };
}

function checkUnique(db: Db, nameAr: string, nameEn: string, exceptId: number): void {
  if (db.prepare('SELECT 1 FROM Categories WHERE NameAr = ? AND Id <> ?').get(nameAr, exceptId)) throw duplicate('nameAr');
  if (db.prepare('SELECT 1 FROM Categories WHERE NameEnKey = ? AND Id <> ?').get(nameEn.toUpperCase(), exceptId)) throw duplicate('nameEn');
}

/** A unique-index failure names its column in the message; used when a parallel save slipped past the check. */
function duplicateFromIndex(error: unknown): DomainError {
  return duplicate(String((error as Error).message).includes('NameEnKey') ? 'nameEn' : 'nameAr');
}

export function createCategory(db: Db, clock: Clock, input: { nameAr?: unknown; nameEn?: unknown }): CategoryDto {
  const { nameAr, nameEn } = normalise(input);
  const now = clock.now().toISOString();
  try {
    return inTransaction(db, () => {
      checkUnique(db, nameAr, nameEn, -1);
      const row = db
        .prepare('INSERT INTO Categories (NameAr, NameEn, NameEnKey, CreatedAt, UpdatedAt) VALUES (?, ?, ?, ?, ?) RETURNING Id, NameAr, NameEn, Version')
        .get(nameAr, nameEn, nameEn.toUpperCase(), now, now) as unknown as CategoryRow;
      return dto(row);
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw duplicateFromIndex(error);
    throw error;
  }
}

export function renameCategory(db: Db, clock: Clock, id: number, input: { nameAr?: unknown; nameEn?: unknown; version?: unknown }): CategoryDto {
  const { nameAr, nameEn } = normalise(input);
  const version = input.version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    throw new DomainError(400, ErrorCodes.Validation, [{ field: 'version', code: 'REQUIRED' }]);
  }
  try {
    return inTransaction(db, () => {
      const current = db.prepare('SELECT Id, Version FROM Categories WHERE Id = ?').get(id) as { Id: number; Version: number } | undefined;
      if (!current) throw new DomainError(404, ErrorCodes.NotFound);
      if (current.Version !== version) throw new DomainError(409, ErrorCodes.Stale);
      checkUnique(db, nameAr, nameEn, id); // excluding itself, so a change of letter case only is accepted (FR-022 AC3)
      const row = db
        .prepare('UPDATE Categories SET NameAr = ?, NameEn = ?, NameEnKey = ?, UpdatedAt = ?, Version = Version + 1 WHERE Id = ? RETURNING Id, NameAr, NameEn, Version')
        .get(nameAr, nameEn, nameEn.toUpperCase(), clock.now().toISOString(), id) as unknown as CategoryRow;
      const active = db.prepare('SELECT COUNT(*) AS n FROM Assets WHERE CategoryId = ? AND Archived = 0').get(id) as { n: number };
      return dto(row, active.n);
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw duplicateFromIndex(error);
    throw error;
  }
}

/** BR-15: refused when any asset, active or archived, uses it. The foreign key catches a parallel asset save (P-03). */
export function deleteCategory(db: Db, id: number): void {
  try {
    inTransaction(db, () => {
      if (!db.prepare('SELECT 1 FROM Categories WHERE Id = ?').get(id)) throw new DomainError(404, ErrorCodes.NotFound);
      const used = db.prepare('SELECT COUNT(*) AS n FROM Assets WHERE CategoryId = ?').get(id) as { n: number };
      if (used.n > 0) throw new DomainError(409, ErrorCodes.CategoryInUse, [{ field: 'category', code: ErrorCodes.CategoryInUse, params: { assets: used.n } }]);
      db.prepare('DELETE FROM Categories WHERE Id = ?').run(id);
    });
  } catch (error) {
    if (isForeignKeyViolation(error)) throw new DomainError(409, ErrorCodes.CategoryInUse);
    throw error;
  }
}
