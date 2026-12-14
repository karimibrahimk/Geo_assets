import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../../../src/server/app.ts';
import { parseSeedArgs, runCommand } from '../../../src/server/cli/commands.ts';
import { assetSearchKey } from '../../../src/common/fold.ts';
import { nextAssetNumber } from '../../../src/server/db/asset-numbers.ts';
import { SqliteCodes, sqliteCode } from '../../../src/server/db/constraints.ts';
import { inTransaction, migrate, openDb, pendingMigrations } from '../../../src/server/db/database.ts';
import { systemClock } from '../../../src/server/domain/clock.ts';
import { loadKsaBorder } from '../../../src/server/domain/ksa-border.ts';
import { createLogger } from '../../../src/server/logging/logger.ts';
import { readLogFiles, startTestApp, tempFolder, testConfig, unique, type TestApp } from '../helpers/test-app.ts';

// T-02 verification: schema constraints, migrations, numbers, builders, seed (FR-024, NFR-009, NFR-001).
const codeOf = (work: () => unknown): number | undefined => {
  try {
    work();
  } catch (error) {
    return sqliteCode(error);
  }
  return undefined;
};

describe('database', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await startTestApp();
  });
  afterAll(async () => {
    await t.close();
  });

  it('migrate a second time changes nothing', () => {
    expect(pendingMigrations(t.db)).toEqual([]);
    expect(migrate(t.db)).toEqual([]);
  });

  it('username is unique in any letter case (BR-05)', async () => {
    const name = unique('Karim');
    await t.data.user({ username: name });
    await expect(t.data.user({ username: name.toUpperCase() })).rejects.toMatchObject({ errcode: SqliteCodes.Unique });
  });

  it('Arabic category name is unique as typed: أ and ا are different names (BR-14)', () => {
    const n = unique('');
    t.data.category({ nameAr: `أعمدة ${n}`, nameEn: `Poles A ${n}` });
    expect(codeOf(() => t.data.category({ nameAr: `اعمدة ${n}`, nameEn: `Poles B ${n}` }))).toBeUndefined();
    expect(codeOf(() => t.data.category({ nameAr: `أعمدة ${n}`, nameEn: `Poles C ${n}` }))).toBe(SqliteCodes.Unique);
  });

  it('English category name is unique in any letter case (BR-14)', () => {
    const n = unique('');
    t.data.category({ nameAr: `فئة أ ${n}`, nameEn: `Trees ${n}` });
    expect(codeOf(() => t.data.category({ nameAr: `فئة ب ${n}`, nameEn: `TREES ${n}` }))).toBe(SqliteCodes.Unique);
  });

  it('an asset needs an existing category (FK)', () => {
    expect(codeOf(() => t.data.asset({ categoryId: 999_999 }))).toBe(SqliteCodes.ForeignKey);
  });

  it('a category in use, even by an archived asset, cannot be deleted (FK, NO ACTION)', () => {
    const n = unique('');
    const c = t.data.category({ nameAr: `فئة ${n}`, nameEn: `In use ${n}` });
    t.data.asset({ categoryId: c.Id, archived: true });
    expect(codeOf(() => t.db.prepare('DELETE FROM Categories WHERE Id = ?').run(c.Id))).toBe(SqliteCodes.ForeignKey);
  });

  it('status and role outside the allowed values are refused (CHECK)', async () => {
    const n = unique('');
    const c = t.data.category({ nameAr: `فئة ${n}`, nameEn: `Check ${n}` });
    expect(codeOf(() => t.data.asset({ categoryId: c.Id, status: 'BAD' }))).toBe(SqliteCodes.Check);
    await expect(t.data.user({ username: unique('owner'), role: 'OWNER' as 'ADMIN' })).rejects.toMatchObject({
      errcode: SqliteCodes.Check,
    });
  });

  it('STRICT tables refuse a value of the wrong type', () => {
    const n = unique('');
    const c = t.data.category({ nameAr: `فئة ${n}`, nameEn: `Strict ${n}` });
    const a = t.data.asset({ categoryId: c.Id });
    expect(codeOf(() => t.db.prepare('UPDATE Assets SET Lat = ? WHERE Id = ?').run('north', a.Id))).toBe(3091);
  });

  it('asset numbers have the A-000000 format and always increase (ADR-0008)', () => {
    const n = unique('');
    const c = t.data.category({ nameAr: `فئة ${n}`, nameEn: `Numbers ${n}` });
    const a = t.data.asset({ categoryId: c.Id, name: 'عمود إنارة' });
    const b = t.data.asset({ categoryId: c.Id });
    expect(a.Number).toMatch(/^A-\d{6,}$/);
    expect(Number(b.Number.slice(2))).toBe(Number(a.Number.slice(2)) + 1);
    expect(a.SearchKey).toBe(assetSearchKey(a.Number, 'عمود إنارة'));
  });

  it('a number is taken only inside a transaction, and a rollback never leaves a duplicate', () => {
    expect(() => nextAssetNumber(t.db)).toThrow(/inside the insert transaction/);
    const before = (t.db.prepare("SELECT Value FROM Counters WHERE Name = 'asset'").get() as { Value: number }).Value;
    expect(() =>
      inTransaction(t.db, () => {
        nextAssetNumber(t.db);
        throw new Error('save failed');
      }),
    ).toThrow('save failed');
    const after = (t.db.prepare("SELECT Value FROM Counters WHERE Name = 'asset'").get() as { Value: number }).Value;
    expect(after).toBe(before);
  });

  it('creates through two database connections get different numbers (write lock, P-06)', async () => {
    const n = unique('');
    const c = t.data.category({ nameAr: `فئة ${n}`, nameEn: `Parallel ${n}` });
    const other = openDb(t.config.dbPath);
    try {
      const { TestData } = await import('../../../src/server/testing/test-data.ts');
      const second = new TestData(other, systemClock);
      const created = await Promise.all(
        Array.from({ length: 8 }, (_, i) => Promise.resolve().then(() => (i % 2 === 0 ? t.data : second).asset({ categoryId: c.Id }))),
      );
      expect(new Set(created.map((a) => a.Number)).size).toBe(8);
    } finally {
      other.close();
    }
  });

  it('test seeding routes create users, categories and assets (P-13)', async () => {
    const u = await t.app.inject({ method: 'POST', url: '/api/_test/users', payload: { username: unique('e2e'), role: 'ADMIN' } });
    expect(u.statusCode).toBe(200);
    expect(u.json()).toMatchObject({ role: 'ADMIN', active: true, version: 1 });
    const n = unique('');
    const c = await t.app.inject({ method: 'POST', url: '/api/_test/categories', payload: { nameAr: `فئة ${n}`, nameEn: `E2E ${n}` } });
    expect(c.statusCode).toBe(200);
    const a = await t.app.inject({ method: 'POST', url: '/api/_test/assets', payload: { categoryId: c.json<{ id: number }>().id } });
    expect(a.statusCode).toBe(200);
    expect(a.json<{ number: string }>().number).toMatch(/^A-\d{6,}$/);
  });
});

describe('migration guard (ADR-0014)', () => {
  it('the app refuses to start while a migration is pending, and logs why', async () => {
    const folder = tempFolder();
    const config = testConfig(folder.root);
    const db = openDb(config.dbPath);
    const logger = await createLogger(config.logDir, false);
    try {
      await expect(buildApp({ config, logger, db, clock: systemClock })).rejects.toThrow(/pending migrations/);
      expect(readLogFiles(config.logDir).some((l) => l.event === 1003)).toBe(true);
    } finally {
      db.close();
      folder.remove();
    }
  });
});

describe('seed command (FR-024, NFR-009)', () => {
  it('parses its arguments', () => {
    expect(parseSeedArgs([])).toEqual({ assets: 200, users: 0 });
    expect(parseSeedArgs(['--assets', '10', '--users', '3'])).toEqual({ assets: 10, users: 3 });
    expect(parseSeedArgs(['--assets'])).toBeUndefined();
    expect(parseSeedArgs(['--assets', '-1'])).toBeUndefined();
    expect(parseSeedArgs(['--colour', '1'])).toBeUndefined();
  });

  it('refuses to seed before migrate; migrate then seed twice: categories and demo users once, assets inside KSA', async () => {
    const folder = tempFolder();
    const dbPath = join(folder.root, 'seed.db');
    const out: string[] = [];
    const errors: string[] = [];
    const border = loadKsaBorder('data/ksa-adm0.geojson');
    const deps = {
      openDb: () => openDb(dbPath),
      clock: systemClock,
      loadBorder: () => border,
      print: (line: string) => out.push(line),
      printError: (line: string) => errors.push(line),
    };
    try {
      expect(await runCommand(['seed'], deps)).toBe(1);
      expect(errors.join()).toContain('pending migrations');
      expect(await runCommand(['seed', '--assets', 'x'], deps)).toBe(2);

      expect(await runCommand(['migrate'], deps)).toBe(0);
      expect(out.at(-1)).toBe('Applied 1 migration(s): 0001_initial');
      expect(await runCommand(['migrate'], deps)).toBe(0);
      expect(out.at(-1)).toBe('No pending migrations; the database is up to date.');

      expect(await runCommand(['seed', '--assets', '40'], deps)).toBe(0);
      expect(await runCommand(['seed', '--assets', '40', '--users', '5'], deps)).toBe(0);
      expect(out.filter((l) => l.startsWith('Demo ')).length).toBe(2);

      const db = openDb(dbPath);
      try {
        const categories = db.prepare('SELECT NameAr, NameEn FROM Categories ORDER BY Id').all();
        expect(categories).toEqual([
          { NameAr: 'أعمدة الإنارة', NameEn: 'Light poles' },
          { NameAr: 'الأشجار', NameEn: 'Trees' },
          { NameAr: 'اللوحات الإرشادية', NameEn: 'Guide signs' },
        ]);
        const users = db.prepare('SELECT Username, Role FROM Users ORDER BY Id').all() as { Username: string; Role: string }[];
        expect(users.slice(0, 2)).toEqual([
          { Username: 'admin', Role: 'ADMIN' },
          { Username: 'viewer', Role: 'VIEWER' },
        ]);
        expect(users).toHaveLength(7);

        const assets = db.prepare('SELECT Number, Name, Lat, Lng, Archived, SearchKey, Status FROM Assets').all() as {
          Number: string; Name: string; Lat: number; Lng: number; Archived: number; SearchKey: string; Status: string;
        }[];
        expect(assets.filter((a) => a.Archived === 0)).toHaveLength(80);
        expect(assets.filter((a) => a.Archived === 1)).toHaveLength(4);
        expect(new Set(assets.map((a) => a.Number)).size).toBe(84);
        for (const a of assets) {
          expect(border.contains(a.Lat, a.Lng)).toBe(true);
          expect(a.SearchKey).toBe(assetSearchKey(a.Number, a.Name));
          expect(Math.round(a.Lat * 1e7) / 1e7).toBe(a.Lat);
        }
        const hashes = db.prepare("SELECT PasswordHash FROM Users WHERE Username IN ('admin', 'viewer')").all() as { PasswordHash: string }[];
        for (const h of hashes) expect(out.join('\n')).not.toContain(h.PasswordHash);
      } finally {
        db.close();
      }
    } finally {
      folder.remove();
    }
  });
});
