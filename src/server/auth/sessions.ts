import { createHash, randomBytes } from 'node:crypto';
import type { Db } from '../db/database.ts';
import type { Clock } from '../domain/clock.ts';

/**
 * Server-side sessions (ADR-0007): a random 256-bit token in the `ga_sid` cookie; only its SHA-256 is stored.
 * Signing out deletes the row, so the token stops working at once.
 */
export const SESSION_COOKIE = 'ga_sid';

export interface CurrentUser {
  id: number;
  username: string;
  fullName: string;
  role: 'ADMIN' | 'VIEWER';
  active: boolean;
  version: number;
}

export interface SessionRow {
  sessionId: number;
  lastSeenAt: string;
  user: CurrentUser;
}

export function hashToken(token: string): Buffer {
  return createHash('sha256').update(token, 'utf8').digest();
}

export function createSession(db: Db, userId: number, clock: Clock): string {
  const token = randomBytes(32).toString('base64url');
  const now = clock.now().toISOString();
  db.prepare('INSERT INTO Sessions (TokenHash, UserId, CreatedAt, LastSeenAt) VALUES (?, ?, ?, ?)').run(
    hashToken(token),
    userId,
    now,
    now,
  );
  return token;
}

export function deleteSession(db: Db, token: string): void {
  db.prepare('DELETE FROM Sessions WHERE TokenHash = ?').run(hashToken(token));
}

/** One query: the session and the **current** user row (BR-02). */
export function findSession(db: Db, token: string): SessionRow | undefined {
  const row = db
    .prepare(
      `SELECT s.Id AS sessionId, s.LastSeenAt AS lastSeenAt, u.Id AS id, u.Username AS username, u.FullName AS fullName,
              u.Role AS role, u.Active AS active, u.Version AS version
         FROM Sessions s JOIN Users u ON u.Id = s.UserId
        WHERE s.TokenHash = ?`,
    )
    .get(hashToken(token)) as
    | { sessionId: number; lastSeenAt: string; id: number; username: string; fullName: string; role: 'ADMIN' | 'VIEWER'; active: number; version: number }
    | undefined;
  if (!row) return undefined;
  return {
    sessionId: row.sessionId,
    lastSeenAt: row.lastSeenAt,
    user: { id: row.id, username: row.username, fullName: row.fullName, role: row.role, active: row.active === 1, version: row.version },
  };
}
