import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runCommand } from '../../../src/server/cli/commands.ts';
import { openDb } from '../../../src/server/db/database.ts';
import { verifyPassword } from '../../../src/server/auth/passwords.ts';
import { systemClock } from '../../../src/server/domain/clock.ts';
import { tempFolder } from '../helpers/test-app.ts';

// ADR-0014: `setup-admin <username>` creates the first Admin with a one-time password; there is no default password.
describe('setup-admin', () => {
  it('creates an active Admin, prints a password once that works, refuses a duplicate and bad arguments', async () => {
    const folder = tempFolder();
    const dbPath = join(folder.root, 'setup.db');
    const out: string[] = [];
    const errors: string[] = [];
    const deps = { openDb: () => openDb(dbPath), clock: systemClock, loadBorder: () => ({ contains: () => true }), print: (l: string) => out.push(l), printError: (l: string) => errors.push(l) };
    try {
      expect(await runCommand(['setup-admin', 'boss'], deps)).toBe(1); // before migrate
      expect(errors.at(-1)).toContain('pending migrations');
      await runCommand(['migrate'], deps);
      expect(await runCommand(['setup-admin', 'boss'], deps)).toBe(0);
      const password = /: (\S+)$/.exec(out.at(-1) ?? '')?.[1] ?? '';
      expect(password.length).toBeGreaterThanOrEqual(15);
      const db = openDb(dbPath);
      const row = db.prepare('SELECT Role, Active, PasswordHash FROM Users WHERE UsernameKey = ?').get('BOSS') as { Role: string; Active: number; PasswordHash: string };
      db.close();
      expect(row).toMatchObject({ Role: 'ADMIN', Active: 1 });
      expect(await verifyPassword(password, row.PasswordHash)).toBe(true);
      expect(await runCommand(['setup-admin', 'BOSS'], deps)).toBe(1); // exists in any case
      expect(await runCommand(['setup-admin'], deps)).toBe(2);
      expect(await runCommand(['setup-admin', 'a b'], deps)).toBe(2);
      expect(await runCommand(['setup-admin', 'ab'], deps)).toBe(2);
    } finally {
      folder.remove();
    }
  });
});
