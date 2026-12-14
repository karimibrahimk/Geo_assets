import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSession } from '../../../src/server/auth/sessions.ts';
import { systemClock } from '../../../src/server/domain/clock.ts';
import { startTestApp, unique, type TestApp } from '../helpers/test-app.ts';

// T-10 FR-020 AC1–AC6, FR-024 AC1; T-11 FR-022 AC1–AC4; T-12 FR-023 AC1–AC2; BR-14, BR-15, BR-17, BR-19; P-02, P-03, P-04.
describe('categories', () => {
  let t: TestApp;
  let admin: string;
  let viewer: string;
  beforeAll(async () => {
    t = await startTestApp();
    admin = createSession(t.db, (await t.data.user({ username: unique('adm.'), role: 'ADMIN' })).Id, systemClock);
    viewer = createSession(t.db, (await t.data.user({ username: unique('vw.'), role: 'VIEWER' })).Id, systemClock);
  });
  afterAll(async () => {
    await t.close();
  });

  const call = (method: 'GET' | 'POST' | 'PATCH' | 'DELETE', url: string, payload?: Record<string, unknown>, cookie = admin) =>
    t.app.inject({ method, url, ...(payload ? { payload } : {}), cookies: { ga_sid: cookie } });
  const add = (nameAr: string, nameEn: string) => call('POST', '/api/categories', { nameAr, nameEn });
  const codes = (res: { json: () => { errors?: { field: string; code: string }[] } }) => (res.json().errors ?? []).map((e) => `${e.field}:${e.code}`);
  const pad = (n: number, c = 'x') => c.repeat(n);

  it('FR-024 AC1: the seeded demo categories are listed in AR and EN (from a builder here)', async () => {
    t.data.category({ nameAr: 'أعمدة الإنارة', nameEn: 'Light poles' });
    const res = await call('GET', '/api/categories');
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual(expect.arrayContaining([expect.objectContaining({ nameAr: 'أعمدة الإنارة', nameEn: 'Light poles', activeAssets: 0 })]));
  });

  it('any signed-in user may read; only an Admin may change (BR-01)', async () => {
    expect((await call('GET', '/api/categories', undefined, viewer)).statusCode).toBe(200);
    expect((await call('POST', '/api/categories', { nameAr: 'ا', nameEn: 'a' }, viewer)).statusCode).toBe(403);
    expect((await call('PATCH', '/api/categories/1', { nameAr: 'ا', nameEn: 'a', version: 1 }, viewer)).statusCode).toBe(403);
    expect((await call('DELETE', '/api/categories/1', undefined, viewer)).statusCode).toBe(403);
  });

  it('AC1 + BR-17: created with trimmed names; both names are returned', async () => {
    const res = await add('  أشجار1 ', ' Trees1');
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ nameAr: 'أشجار1', nameEn: 'Trees1', activeAssets: 0, version: 1 });
  });

  it('AC2 / BR-19: missing, empty and spaces-only names are refused with the field', async () => {
    expect(codes(await call('POST', '/api/categories', { nameEn: 'OnlyEn' }))).toEqual(['nameAr:REQUIRED']);
    expect(codes(await call('POST', '/api/categories', { nameAr: 'فقط' }))).toEqual(['nameEn:REQUIRED']);
    expect(codes(await add('   ', '   '))).toEqual(['nameAr:REQUIRED', 'nameEn:REQUIRED']);
  });

  it('AC3: the same Arabic name → 409 DUPLICATE on nameAr; AC5: أ vs ا is accepted', async () => {
    expect((await add('لوحات', 'Signs A')).statusCode).toBe(201);
    const dup = await add('لوحات', 'Signs B');
    expect(dup.statusCode).toBe(409);
    expect(dup.json()).toMatchObject({ code: 'DUPLICATE', errors: [{ field: 'nameAr', code: 'DUPLICATE' }] });
    expect((await add('أعمدة', 'Poles A')).statusCode).toBe(201);
    expect((await add('اعمدة', 'Poles B')).statusCode).toBe(201);
  });

  it('AC4: the English name is unique ignoring letter case', async () => {
    expect((await add('حدائق', 'Gardens')).statusCode).toBe(201);
    const dup = await add('منتزهات', 'gARdens');
    expect(dup.statusCode).toBe(409);
    expect(dup.json().errors).toEqual([expect.objectContaining({ field: 'nameEn', code: 'DUPLICATE' })]);
  });

  it('AC6: 50 characters accepted, 51 refused with the rule', async () => {
    expect((await add(pad(50, 'ع'), pad(50))).statusCode).toBe(201);
    expect(codes(await add(pad(51, 'غ'), 'ok51'))).toEqual(['nameAr:TOO_LONG']);
    expect(codes(await add('ok51b', pad(51, 'y')))).toEqual(['nameEn:TOO_LONG']);
  });

  it('a refused add stores nothing', async () => {
    const before = (await call('GET', '/api/categories')).json().length;
    await add('   ', 'Nothing');
    expect((await call('GET', '/api/categories')).json().length).toBe(before);
  });

  it('P-03: two parallel adds of the same name → one 201, one 409', async () => {
    const results = await Promise.all([add('متوازي', 'Parallel'), add('متوازي', 'Parallel')]);
    expect(results.map((r) => r.statusCode).sort()).toEqual([201, 409]);
  });

  it('the list counts ACTIVE assets only', async () => {
    const c = t.data.category({ nameAr: 'عدّاد', nameEn: 'Counter' });
    t.data.asset({ categoryId: c.Id });
    t.data.asset({ categoryId: c.Id });
    t.data.asset({ categoryId: c.Id, archived: true });
    const list = (await call('GET', '/api/categories')).json() as { id: number; activeAssets: number }[];
    expect(list.find((x) => x.id === c.Id)?.activeAssets).toBe(2);
  });

  describe('T-11 rename', () => {
    it('AC1: renamed; its assets show the new name (they reference the id)', async () => {
      const c = t.data.category({ nameAr: 'قديم', nameEn: 'Old' });
      const a = t.data.asset({ categoryId: c.Id });
      const res = await call('PATCH', `/api/categories/${c.Id}`, { nameAr: 'جديد', nameEn: 'New', version: c.Version });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toMatchObject({ nameAr: 'جديد', nameEn: 'New', version: c.Version + 1, activeAssets: 1 });
      const joined = t.db.prepare('SELECT c.NameAr, c.NameEn FROM Assets a JOIN Categories c ON c.Id = a.CategoryId WHERE a.Id = ?').get(a.Id);
      expect(joined).toMatchObject({ NameAr: 'جديد', NameEn: 'New' });
    });

    it('AC2: a name used by another category is refused', async () => {
      const a = t.data.category({ nameAr: 'اسم-أ', nameEn: 'Name A' });
      const b = t.data.category({ nameAr: 'اسم-ب', nameEn: 'Name B' });
      const ar = await call('PATCH', `/api/categories/${b.Id}`, { nameAr: a.NameAr, nameEn: 'Name B', version: b.Version });
      expect(ar.json().errors).toEqual([expect.objectContaining({ field: 'nameAr', code: 'DUPLICATE' })]);
      const en = await call('PATCH', `/api/categories/${b.Id}`, { nameAr: 'اسم-ب', nameEn: 'name a', version: b.Version });
      expect(en.json().errors).toEqual([expect.objectContaining({ field: 'nameEn', code: 'DUPLICATE' })]);
    });

    it('AC3: a change of letter case only in its own English name is accepted', async () => {
      const c = t.data.category({ nameAr: 'حالة', nameEn: 'trees case' });
      const res = await call('PATCH', `/api/categories/${c.Id}`, { nameAr: 'حالة', nameEn: 'Trees Case', version: c.Version });
      expect(res.statusCode).toBe(200);
      expect(res.json().nameEn).toBe('Trees Case');
    });

    it('AC4: 51 characters or only spaces → refused, the old names stay', async () => {
      const c = t.data.category({ nameAr: 'ثابت', nameEn: 'Stable' });
      expect(codes(await call('PATCH', `/api/categories/${c.Id}`, { nameAr: pad(51, 'ع'), nameEn: 'Stable', version: 1 }))).toEqual(['nameAr:TOO_LONG']);
      expect(codes(await call('PATCH', `/api/categories/${c.Id}`, { nameAr: 'ثابت', nameEn: '   ', version: 1 }))).toEqual(['nameEn:REQUIRED']);
      expect(t.db.prepare('SELECT NameAr, NameEn FROM Categories WHERE Id = ?').get(c.Id)).toMatchObject({ NameAr: 'ثابت', NameEn: 'Stable' });
    });

    it('P-04: old version → 409 STALE; unknown → 404; no version → 400', async () => {
      const c = t.data.category({ nameAr: 'نسخة', nameEn: 'Versioned' });
      expect((await call('PATCH', `/api/categories/${c.Id}`, { nameAr: 'نسخة2', nameEn: 'Versioned2', version: 9 })).json()).toMatchObject({ code: 'STALE' });
      expect((await call('PATCH', '/api/categories/99999', { nameAr: 'س', nameEn: 's', version: 1 })).statusCode).toBe(404);
      expect((await call('PATCH', `/api/categories/${c.Id}`, { nameAr: 'س', nameEn: 's' })).statusCode).toBe(400);
    });
  });

  describe('T-12 delete', () => {
    it('AC1: a category with an active asset, or only an archived one, is refused with the reason and the count', async () => {
      const a = t.data.category({ nameAr: 'نشط', nameEn: 'WithActive' });
      t.data.asset({ categoryId: a.Id });
      const refused = await call('DELETE', `/api/categories/${a.Id}`);
      expect(refused.statusCode).toBe(409);
      expect(refused.json()).toMatchObject({ code: 'CATEGORY_IN_USE', errors: [{ params: { assets: 1 } }] });
      const b = t.data.category({ nameAr: 'مؤرشف', nameEn: 'WithArchived' });
      t.data.asset({ categoryId: b.Id, archived: true });
      expect((await call('DELETE', `/api/categories/${b.Id}`)).statusCode).toBe(409);
      expect(t.db.prepare('SELECT COUNT(*) AS n FROM Categories WHERE Id IN (?, ?)').get(a.Id, b.Id)).toMatchObject({ n: 2 });
    });

    it('AC2: an unused category is removed; deleting it again → 404', async () => {
      const c = t.data.category({ nameAr: 'فارغ', nameEn: 'Unused' });
      expect((await call('DELETE', `/api/categories/${c.Id}`)).statusCode).toBe(204);
      expect((await call('DELETE', `/api/categories/${c.Id}`)).statusCode).toBe(404);
    });

    it('race: the foreign key refuses an asset saved after the check (P-03)', () => {
      const c = t.data.category({ nameAr: 'سباق', nameEn: 'Race' });
      t.db.prepare('DELETE FROM Categories WHERE Id = ?').run(c.Id);
      expect(() => t.data.asset({ categoryId: c.Id })).toThrow();
    });
  });

});
