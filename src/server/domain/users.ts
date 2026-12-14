import { checkFullName, checkPassword, checkRole, checkUsername, normaliseName, type FieldIssue, type RoleValue } from '../../common/user-rules.ts';
import { isCommonPassword } from '../auth/blocklist.ts';
import { hashPassword } from '../auth/passwords.ts';
import { isUniqueViolation } from '../db/constraints.ts';
import type { Db } from '../db/database.ts';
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
