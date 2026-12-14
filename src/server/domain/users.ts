import { checkFullName, checkPassword, checkRole, checkUsername, normaliseName, type FieldIssue, type RoleValue } from '../../common/user-rules.ts';
import { isCommonPassword } from '../auth/blocklist.ts';
import { hashPassword } from '../auth/passwords.ts';
import { isUniqueViolation } from '../db/constraints.ts';
import { inTransaction, type Db } from '../db/database.ts';
import type { Clock } from './clock.ts';
import { DomainError, ErrorCodes } from '../errors/problems.ts';


/** User management rules (F-01): validation (P-02), uniqueness (P-03), storage. Routes stay thin (P-01). */
export interface UserDto {
  id: number;
  username: string;
  fullName: string;
  role: RoleValue;
  active: boolean;
  version: number;
}

interface UserRow {
  Id: number;
  Username: string;
  FullName: string;
  Role: RoleValue;
  Active: number;
  Version: number;
}

export const toUserDto = (row: UserRow): UserDto => ({
  id: row.Id,
  username: row.Username,
  fullName: row.FullName,
  role: row.Role,
  active: row.Active === 1,
  version: row.Version,
});

export function listUsers(db: Db): UserDto[] {
  const rows = db.prepare('SELECT Id, Username, FullName, Role, Active, Version FROM Users ORDER BY UsernameKey').all() as unknown as UserRow[];
  return rows.map(toUserDto);
}

export interface NewUserInput {
  username?: unknown;
  fullName?: unknown;
  role?: unknown;
  password?: unknown;
}

/** The password policy of ADR-0007 on top of the shared field rules: not trimmed, length, blocklist. */
export function passwordIssue(password: unknown): FieldIssue | { field: 'password'; code: 'COMMON_PASSWORD' } | undefined {
  const issue = checkPassword(password);
  if (issue) return issue;
  return isCommonPassword(password as string) ? { field: 'password', code: 'COMMON_PASSWORD' } : undefined;
}

export async function createUser(db: Db, clock: Clock, input: NewUserInput): Promise<UserDto> {
  const username = normaliseName(input.username);
  const fullName = normaliseName(input.fullName);
  const issues = [checkUsername(username), checkFullName(fullName), checkRole(input.role), passwordIssue(input.password)].filter(
    (issue) => issue !== undefined,
  );
  if (issues.length > 0) throw new DomainError(400, ErrorCodes.Validation, issues);

  const key = username.toUpperCase();
  const duplicate = (): DomainError => new DomainError(409, ErrorCodes.Duplicate, [{ field: 'username', code: ErrorCodes.Duplicate }]);
  if (db.prepare('SELECT 1 FROM Users WHERE UsernameKey = ?').get(key)) throw duplicate();

  const hash = await hashPassword(input.password as string);
  const now = clock.now().toISOString();
  try {
    const row = db
      .prepare(
        `INSERT INTO Users (Username, UsernameKey, FullName, Role, Active, PasswordHash, CreatedAt, UpdatedAt)
         VALUES (?, ?, ?, ?, 1, ?, ?, ?) RETURNING Id, Username, FullName, Role, Active, Version`,
      )
      .get(username, key, fullName, input.role as RoleValue, hash, now, now) as unknown as UserRow;
    return toUserDto(row);
  } catch (error) {
    if (isUniqueViolation(error)) throw duplicate(); // a parallel create got in first (P-03)
    throw error;
  }
}

// ---- Changing another user (T-07 FR-005, T-08 FR-006, T-09 FR-007) ----

const SELECT_USER = 'SELECT Id, Username, FullName, Role, Active, Version FROM Users WHERE Id = ?';

function target(db: Db, id: number): UserRow {
  const row = db.prepare(SELECT_USER).get(id) as UserRow | undefined;
  if (!row) throw new DomainError(404, ErrorCodes.NotFound);
  return row;
}

const selfAction = (): DomainError => new DomainError(409, ErrorCodes.SelfAction);
const lastAdmin = (): DomainError => new DomainError(409, ErrorCodes.LastAdmin);
const stale = (): DomainError => new DomainError(409, ErrorCodes.Stale);

/** P-04: `version` is the one the screen read; a different stored version means someone else changed the record. */
function versionOf(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new DomainError(400, ErrorCodes.Validation, [{ field: 'version', code: 'REQUIRED' }]);
  }
  return value;
}

/** BR-03 / P-05: how many other active Admins exist. Called inside the write transaction, so the count cannot go stale. */
function otherActiveAdmins(db: Db, excludingId: number): number {
  const row = db.prepare("SELECT COUNT(*) AS n FROM Users WHERE Role = 'ADMIN' AND Active = 1 AND Id <> ?").get(excludingId) as { n: number };
  return row.n;
}

function bump(db: Db, clock: Clock, id: number, version: number, set: string, args: (string | number)[]): UserDto {
  const row = db
    .prepare(`UPDATE Users SET ${set}, UpdatedAt = ?, Version = Version + 1 WHERE Id = ? AND Version = ? RETURNING Id, Username, FullName, Role, Active, Version`)
    .get(...args, clock.now().toISOString(), id, version) as unknown as UserRow | undefined;
  if (!row) throw stale();
  return toUserDto(row);
}

/** FR-005: full name and role of another user. The username is not in the input at all. */
export function updateUser(db: Db, clock: Clock, actorId: number, id: number, input: { fullName?: unknown; role?: unknown; version?: unknown }): UserDto {
  const fullName = normaliseName(input.fullName);
  const issues = [checkFullName(fullName), checkRole(input.role)].filter((issue) => issue !== undefined);
  if (issues.length > 0) throw new DomainError(400, ErrorCodes.Validation, issues);
  const version = versionOf(input.version);
  const role = input.role as RoleValue;

  return inTransaction(db, () => {
    const current = target(db, id);
    if (id === actorId && role !== current.Role) throw selfAction(); // BR-03
    if (current.Version !== version) throw stale();
    if (current.Role === 'ADMIN' && role !== 'ADMIN' && current.Active === 1 && otherActiveAdmins(db, id) === 0) throw lastAdmin();
    return bump(db, clock, id, version, 'FullName = ?, Role = ?', [fullName, role]);
  });
}

/** FR-006: deactivate or reactivate. A deactivation also ends the user's sessions, in the same transaction. */
export function setActive(db: Db, clock: Clock, actorId: number, id: number, input: { active?: unknown; version?: unknown }): UserDto {
  if (typeof input.active !== 'boolean') throw new DomainError(400, ErrorCodes.Validation, [{ field: 'active', code: 'REQUIRED' }]);
  const version = versionOf(input.version);
  const active = input.active;

  return inTransaction(db, () => {
    const current = target(db, id);
    if (id === actorId && !active) throw selfAction(); // BR-03
    if (current.Version !== version) throw stale();
    if (!active) {
      if (current.Role === 'ADMIN' && current.Active === 1 && otherActiveAdmins(db, id) === 0) throw lastAdmin();
      db.prepare('DELETE FROM Sessions WHERE UserId = ?').run(id);
    }
    return bump(db, clock, id, version, 'Active = ?', [active ? 1 : 0]);
  });
}

/** FR-007: another user's password. Their sessions are kept: the spec does not ask to end them. */
export async function resetPassword(db: Db, clock: Clock, actorId: number, id: number, input: { password?: unknown; version?: unknown }): Promise<UserDto> {
  const issue = passwordIssue(input.password);
  if (issue) throw new DomainError(400, ErrorCodes.Validation, [issue]);
  const version = versionOf(input.version);
  const hash = await hashPassword(input.password as string); // slow on purpose, so outside the transaction

  return inTransaction(db, () => {
    const current = target(db, id);
    if (id === actorId) throw selfAction(); // BR-03
    if (current.Version !== version) throw stale();
    return bump(db, clock, id, version, 'PasswordHash = ?', [hash]);
  });
}
