import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSession } from '../../../src/server/auth/sessions.ts';
import { systemClock } from '../../../src/server/domain/clock.ts';
import { startTestApp, unique, type TestApp } from '../helpers/test-app.ts';

// T-37 / NFR-012 / P-04: the second of two overlapping changes gets 409 STALE and changes nothing.
describe('concurrent changes (P-04)', () => {
  let t: TestApp;
  let admin: string;
  beforeAll(async () => {
    t = await startTestApp();
    admin = createSession(t.db, (await t.data.user({ username: unique('adm.'), role: 'ADMIN' })).Id, systemClock);
  });
  afterAll(async () => {
    await t.close();
  });
  const call = (method: 'PATCH' | 'POST', url: string, payload: Record<string, unknown>) => t.app.inject({ method, url, payload, cookies: { ga_sid: admin } });
  const asset = (c: number, over: Record<string, unknown> = {}) => ({ name: 'x', categoryId: c, status: 'GOOD', lat: 24.7, lng: 46.7, ...over });

  it('asset edit / asset edit: the second save is STALE and the first stays', async () => {
    const c = t.data.category({ nameAr: 'ت', nameEn: 'Conc A' });
    const a = t.data.asset({ categoryId: c.Id });
    expect((await call('PATCH', `/api/assets/${a.Id}`, { ...asset(c.Id, { name: 'first' }), version: a.Version })).statusCode).toBe(200);
    const second = await call('PATCH', `/api/assets/${a.Id}`, { ...asset(c.Id, { name: 'second' }), version: a.Version });
    expect(second.json()).toMatchObject({ code: 'STALE' });
    expect(t.db.prepare('SELECT Name FROM Assets WHERE Id = ?').get(a.Id)).toMatchObject({ Name: 'first' });
  });

  it('asset edit / archive: archive first → the edit is 404 (gone); edit first → the archive is STALE', async () => {
    const c = t.data.category({ nameAr: 'ث', nameEn: 'Conc B' });
    const a = t.data.asset({ categoryId: c.Id });
    await call('POST', `/api/assets/${a.Id}/archive`, { version: a.Version });
    expect((await call('PATCH', `/api/assets/${a.Id}`, { ...asset(c.Id), version: a.Version })).statusCode).toBe(404);
    const b = t.data.asset({ categoryId: c.Id });
    await call('PATCH', `/api/assets/${b.Id}`, { ...asset(c.Id, { name: 'edited' }), version: b.Version });
    expect((await call('POST', `/api/assets/${b.Id}/archive`, { version: b.Version })).json()).toMatchObject({ code: 'STALE' });
  });

  it('category rename / rename: the second is STALE', async () => {
    const c = t.data.category({ nameAr: 'ج', nameEn: 'Conc C' });
    await call('PATCH', `/api/categories/${c.Id}`, { nameAr: 'ج1', nameEn: 'Conc C1', version: c.Version });
    expect((await call('PATCH', `/api/categories/${c.Id}`, { nameAr: 'ج2', nameEn: 'Conc C2', version: c.Version })).json()).toMatchObject({ code: 'STALE' });
  });

  it('user edit / deactivate: the stale edit is refused', async () => {
    const u = await t.data.user({ username: unique('cu.'), role: 'VIEWER' });
    await call('POST', `/api/users/${u.Id}/active`, { active: false, version: u.Version });
    expect((await call('PATCH', `/api/users/${u.Id}`, { fullName: 'late', role: 'VIEWER', version: u.Version })).json()).toMatchObject({ code: 'STALE' });
  });
});
