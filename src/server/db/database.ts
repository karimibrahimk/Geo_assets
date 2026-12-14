import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { migrations } from './migrations.ts';

/**
 * The SQLite database (ADR-0019) through Node's built-in `node:sqlite`. All database access lives in src/server/db
 * and the repositories, so a later switch of driver or database touches one place.
 */
export type Db = DatabaseSync;

export function openDb(path: string): Db {
  if (path !== ':memory:') {
    mkdirSync(dirname(path), { recursive: true });
  }
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA synchronous = NORMAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
  `);
  return db;
}

/**
 * Runs `work` in one write transaction (P-03). BEGIN IMMEDIATE takes the write lock at the start. Inside this process
 * no other request can interleave, because `work` is synchronous (no `await`); another process (the CLI) waits up to
 * busy_timeout. Any error rolls everything back: no partial writes.
 */
export function inTransaction<T>(db: Db, work: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function ensureMigrationTable(db: Db): void {
  db.exec('CREATE TABLE IF NOT EXISTS _migrations (Name TEXT PRIMARY KEY, AppliedAt TEXT NOT NULL) STRICT');
}

export function pendingMigrations(db: Db): string[] {
  ensureMigrationTable(db);
  const applied = new Set(
    (db.prepare('SELECT Name FROM _migrations').all() as { Name: string }[]).map((row) => row.Name),
  );
  return migrations.filter((m) => !applied.has(m.name)).map((m) => m.name);
}

/** Applies every pending migration, each in its own transaction. Returns the names applied (empty = up to date). */
export function migrate(db: Db, now: Date = new Date()): string[] {
  const pending = new Set(pendingMigrations(db));
  const done: string[] = [];
  for (const m of migrations) {
    if (!pending.has(m.name)) continue;
    inTransaction(db, () => {
      db.exec(m.sql);
      db.prepare('INSERT INTO _migrations (Name, AppliedAt) VALUES (?, ?)').run(m.name, now.toISOString());
    });
    done.push(m.name);
  }
  return done;
}
