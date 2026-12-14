import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSession } from '../../../src/server/auth/sessions.ts';
import { systemClock } from '../../../src/server/domain/clock.ts';
import { basemaps } from '../../../src/server/routes/misc.ts';
import { startTestApp, unique, type TestApp } from '../helpers/test-app.ts';

// T-26 FR-040…FR-042 (BR-09, BR-12) and T-13 GET /api/config (ADR-0005 fallback).
describe('dashboard and config', () => {
  let t: TestApp;
  let viewer: string;
  beforeAll(async () => {
    t = await startTestApp();
    viewer = createSession(t.db, (await t.data.user({ username: unique('vw.'), role: 'VIEWER' })).Id, systemClock);
  });
  afterAll(async () => {
    await t.close();
  });
  const get = async () => (await t.app.inject({ method: 'GET', url: '/api/dashboard', cookies: { ga_sid: viewer } })).json();

  it('FR-040 AC2 / FR-041 AC2: nothing registered → zeros, not errors; categories with 0 are listed', async () => {
    t.data.category({ nameAr: 'فارغ', nameEn: 'Empty' });
    const d = await get();
    expect(d).toMatchObject({ total: 0, byStatus: { GOOD: 0, MAINT: 0, OUT: 0 } });
    expect(d.byCategory).toEqual([expect.objectContaining({ nameEn: 'Empty', count: 0 })]);
  });

  it('FR-040…042: counts exclude archived assets; the sums equal the total; a status change or archive shows at once', async () => {
    const a = t.data.category({ nameAr: 'أ', nameEn: 'Aaa' });
    const b = t.data.category({ nameAr: 'ب', nameEn: 'Bbb' });
    t.data.asset({ categoryId: a.Id, status: 'GOOD' });
    t.data.asset({ categoryId: a.Id, status: 'MAINT' });
    const moving = t.data.asset({ categoryId: b.Id, status: 'GOOD' });
    t.data.asset({ categoryId: b.Id, status: 'OUT', archived: true });
    let d = await get();
    expect(d.total).toBe(3);
    expect(d.byStatus).toEqual({ GOOD: 2, MAINT: 1, OUT: 0 });
    expect(d.byCategory.reduce((n: number, c: { count: number }) => n + c.count, 0)).toBe(3);
    expect(d.byCategory.find((c: { nameEn: string }) => c.nameEn === 'Bbb').count).toBe(1);
    t.db.prepare("UPDATE Assets SET Status = 'OUT' WHERE Id = ?").run(moving.Id);
    d = await get();
    expect(d.byStatus).toEqual({ GOOD: 1, MAINT: 1, OUT: 1 });
    t.db.prepare('UPDATE Assets SET Archived = 1 WHERE Id = ?').run(moving.Id);
    expect((await get()).total).toBe(2);
  });

  it('a visitor who is not signed in gets 401', async () => {
    expect((await t.app.inject({ method: 'GET', url: '/api/dashboard' })).statusCode).toBe(401);
  });

  it('config: with no key, satellite is absent and streets is the default; with a key it is first and the default', () => {
    const none = basemaps({ esriApiKey: undefined });
    expect(none.basemaps.map((x) => x.id)).toEqual(['streets', 'dark', 'none']);
    expect(none.default).toBe('streets');
    expect(none).not.toHaveProperty('esriKey');
    const keyed = basemaps({ esriApiKey: 'k' });
    expect(keyed.basemaps.map((x) => x.id)).toEqual(['satellite', 'streets', 'dark', 'none']);
    expect(keyed.default).toBe('satellite');
  });

  it('GET /api/config is open to anyone', async () => {
    const res = await t.app.inject({ method: 'GET', url: '/api/config' });
    expect(res.statusCode).toBe(200);
    expect(res.json().default).toBe('streets');
  });
});
