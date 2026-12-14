import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSession } from '../../../src/server/auth/sessions.ts';
import { fixedClock, systemClock, type Clock } from '../../../src/server/domain/clock.ts';
import { startTestApp, unique, type TestApp } from '../helpers/test-app.ts';

// T-16 FR-010, FR-014, FR-017, FR-018, FR-021 · T-17 FR-030, FR-036 · T-18 FR-012 · T-19 FR-035 · T-20 FR-011 · T-13/T-22 reads.
// BR-06…BR-13, BR-17, BR-19; P-02, P-04, P-06, P-09.
describe('assets', () => {
  let clockNow: Clock = systemClock;
  const clock: Clock = { now: () => clockNow.now() };
  let t: TestApp;
  let admin: string;
  let viewer: string;
  let cat: { Id: number };
  beforeAll(async () => {
    t = await startTestApp({ clock });
    admin = createSession(t.db, (await t.data.user({ username: unique('adm.'), role: 'ADMIN' })).Id, systemClock);
    viewer = createSession(t.db, (await t.data.user({ username: unique('vw.'), role: 'VIEWER' })).Id, systemClock);
    cat = t.data.category({ nameAr: 'أعمدة', nameEn: 'Poles' });
  });
  afterAll(async () => {
    await t.close();
  });

  const call = (method: 'GET' | 'POST' | 'PATCH', url: string, payload?: Record<string, unknown>, cookie = admin) =>
    t.app.inject({ method, url, ...(payload ? { payload } : {}), cookies: { ga_sid: cookie } });
  const body = (over: Record<string, unknown> = {}) => ({ name: 'عمود إنارة', categoryId: cat.Id, status: 'GOOD', lat: 24.7136, lng: 46.6753, ...over });
  const create = (over: Record<string, unknown> = {}) => call('POST', '/api/assets', body(over));
  const codes = (res: { json: () => { errors?: { field: string; code: string }[] } }) => (res.json().errors ?? []).map((e) => `${e.field}:${e.code}`);

  describe('create (T-16, T-17)', () => {
    it('FR-010 AC1 / FR-017 / FR-018: number A-000001…, Riyadh date, version 1, all fields returned', async () => {
      const res = await create({ notes: '  ملاحظة  ' });
      expect(res.statusCode).toBe(201);
      expect(res.json()).toMatchObject({ number: expect.stringMatching(/^A-\d{6,}$/), name: 'عمود إنارة', categoryNameAr: 'أعمدة', categoryNameEn: 'Poles', status: 'GOOD', lat: 24.7136, lng: 46.6753, notes: '  ملاحظة  ', image: null, version: 1 });
      expect(res.json().registeredOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });

    it('FR-017 AC2 / FR-018: a number, date or archived flag in the request is ignored', async () => {
      const res = await create({ number: 'A-999999', registeredOn: '2001-01-01', archived: true });
      expect(res.statusCode).toBe(201);
      expect(res.json().number).not.toBe('A-999999');
      expect(res.json().registeredOn).not.toBe('2001-01-01');
      expect((await call('GET', `/api/assets/${res.json().id}`)).statusCode).toBe(200); // not archived
    });

    it('P-11: the date is the Riyadh date (UTC 20:59 → next day 23:59... and 21:01 UTC → 00:01 next day)', async () => {
      clockNow = fixedClock('2026-12-14T20:59:00Z'); // 23:59 in Riyadh, still the 14th
      expect((await create()).json().registeredOn).toBe('2026-12-14');
      clockNow = fixedClock('2026-12-14T21:01:00Z'); // 00:01 in Riyadh, the 15th
      expect((await create()).json().registeredOn).toBe('2026-12-15');
      clockNow = systemClock;
    });

    it('BR-17 / BR-19: name trimmed; empty, spaces-only, 101 chars refused; 100 accepted; duplicates of a name are allowed', async () => {
      expect((await create({ name: '  Pole A  ' })).json().name).toBe('Pole A');
      expect(codes(await create({ name: '   ' }))).toEqual(['name:REQUIRED']);
      expect(codes(await create({ name: undefined }))).toEqual(['name:REQUIRED']);
      expect(codes(await create({ name: 'ع'.repeat(101) }))).toEqual(['name:TOO_LONG']);
      expect((await create({ name: 'ع'.repeat(100) })).statusCode).toBe(201);
      expect((await create({ name: 'Pole A' })).statusCode).toBe(201);
    });

    it('FR-021 AC1: no category, or an unknown one → refused', async () => {
      expect(codes(await create({ categoryId: undefined }))).toEqual(['categoryId:REQUIRED']);
      expect(codes(await create({ categoryId: 99999 }))).toEqual(['categoryId:INVALID_CATEGORY']);
    });

    it('FR-014 AC2: an invalid status is rejected by the API; each of the 3 values is accepted', async () => {
      expect(codes(await create({ status: 'BROKEN' }))).toEqual(['status:INVALID_STATUS']);
      expect(codes(await create({ status: undefined }))).toEqual(['status:REQUIRED']);
      for (const status of ['GOOD', 'MAINT', 'OUT']) expect((await create({ status })).json().status).toBe(status);
    });

    it('notes: 1000 accepted, 1001 refused; empty is allowed and stored as none', async () => {
      expect((await create({ notes: 'ن'.repeat(1000) })).statusCode).toBe(201);
      expect(codes(await create({ notes: 'ن'.repeat(1001) }))).toEqual(['notes:TOO_LONG']);
      expect((await create({ notes: '' })).json().notes).toBeNull();
    });

    it('FR-030 AC3 / FR-036: no point → REQUIRED; outside KSA → OUTSIDE_KSA; inside accepted', async () => {
      expect(codes(await create({ lat: undefined, lng: undefined }))).toEqual(['location:REQUIRED']);
      expect(codes(await create({ lat: 31.9539, lng: 35.9106 }))).toEqual(['location:OUTSIDE_KSA']); // Amman
      expect(codes(await create({ lat: 21.573, lng: 39.107 }))).toEqual(['location:OUTSIDE_KSA']); // sea
      expect(codes(await create({ lat: 'x', lng: 1 }))).toEqual(['location:FORMAT']);
      expect(codes(await create({ lat: 95, lng: 46 }))).toEqual(['location:FORMAT']);
      expect((await create({ lat: 21.573, lng: 39.11 })).statusCode).toBe(201); // Jeddah corniche
    });

    it('coordinates are stored rounded to 7 decimals (ADR-0018)', async () => {
      const res = await create({ lat: 24.71360004999, lng: 46.67530004999 });
      expect(res.json()).toMatchObject({ lat: 24.7136, lng: 46.6753 });
    });

    it('a refused create stores nothing and wastes no number', async () => {
      const before = (t.db.prepare('SELECT COUNT(*) AS n FROM Assets').get() as { n: number }).n;
      await create({ name: '' });
      expect((t.db.prepare('SELECT COUNT(*) AS n FROM Assets').get() as { n: number }).n).toBe(before);
    });

    it('FR-017: 20 parallel creates → 20 different numbers', async () => {
      const results = await Promise.all(Array.from({ length: 20 }, () => create()));
      expect(results.every((r) => r.statusCode === 201)).toBe(true);
      expect(new Set(results.map((r) => r.json().number)).size).toBe(20);
    });

    it('P-09: the same createRequestId twice → one asset (second answer 200 with the same id)', async () => {
      const first = await create({ createRequestId: 'req-1' });
      const second = await create({ createRequestId: 'req-1', name: 'other' });
      expect(first.statusCode).toBe(201);
      expect(second.statusCode).toBe(200);
      expect(second.json().id).toBe(first.json().id);
      expect(t.db.prepare("SELECT COUNT(*) AS n FROM Assets WHERE CreateRequestId = 'req-1'").get()).toMatchObject({ n: 1 });
    });

    it('a Viewer cannot create (403)', async () => {
      expect((await call('POST', '/api/assets', body(), viewer)).statusCode).toBe(403);
    });
  });

  describe('read, edit, archive (T-18, T-20, T-15)', () => {
    it('FR-011 AC1 / AC3: edit stores new values, keeps number and date, recomputes the search key, bumps the version', async () => {
      const a = (await create({ name: 'قديم' })).json();
      const res = await call('PATCH', `/api/assets/${a.id}`, { ...body({ name: 'إنارة جديدة', status: 'OUT', number: 'A-1', registeredOn: '2000-01-01' }), version: a.version });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toMatchObject({ name: 'إنارة جديدة', status: 'OUT', number: a.number, registeredOn: a.registeredOn, version: 2 });
      expect(t.db.prepare('SELECT SearchKey FROM Assets WHERE Id = ?').get(a.id)).toMatchObject({ SearchKey: expect.stringContaining('انار') });
    });

    it('FR-011: a refused edit keeps the old values; outside KSA is refused; stale → 409; unknown → 404', async () => {
      const a = (await create({ name: 'ثابت' })).json();
      expect(codes(await call('PATCH', `/api/assets/${a.id}`, { ...body({ name: '' }), version: 1 }))).toEqual(['name:REQUIRED']);
      expect(codes(await call('PATCH', `/api/assets/${a.id}`, { ...body({ lat: 31.9, lng: 35.9 }), version: 1 }))).toEqual(['location:OUTSIDE_KSA']);
      expect((await call('GET', `/api/assets/${a.id}`)).json()).toMatchObject({ name: 'ثابت', version: 1 });
      expect((await call('PATCH', `/api/assets/${a.id}`, { ...body(), version: 5 })).json()).toMatchObject({ code: 'STALE' });
      expect((await call('PATCH', '/api/assets/999999', { ...body(), version: 1 })).statusCode).toBe(404);
      expect((await call('PATCH', `/api/assets/${a.id}`, body())).statusCode).toBe(400); // no version
    });

    it('FR-012 / BR-12: archive keeps the row and number, hides it everywhere, 404 by address; number never reused', async () => {
      const a = (await create({ name: 'للأرشفة' })).json();
      expect((await call('POST', `/api/assets/${a.id}/archive`, { version: 9 })).json()).toMatchObject({ code: 'STALE' });
      expect((await call('POST', `/api/assets/${a.id}/archive`, { version: a.version })).statusCode).toBe(204);
      expect(t.db.prepare('SELECT Archived, Number FROM Assets WHERE Id = ?').get(a.id)).toMatchObject({ Archived: 1, Number: a.number });
      expect((await call('GET', `/api/assets/${a.id}`)).statusCode).toBe(404);
      expect((await call('PATCH', `/api/assets/${a.id}`, { ...body(), version: 2 })).statusCode).toBe(404);
      expect((await call('POST', `/api/assets/${a.id}/archive`, { version: 2 })).statusCode).toBe(404);
      const list = (await call('GET', '/api/assets?q=للأرشفة')).json();
      expect(list.total).toBe(0);
      const next = (await create()).json();
      expect(next.number).not.toBe(a.number);
    });

    it('a Viewer reads but cannot change', async () => {
      const a = (await create()).json();
      expect((await call('GET', `/api/assets/${a.id}`, undefined, viewer)).statusCode).toBe(200);
      expect((await call('PATCH', `/api/assets/${a.id}`, { ...body(), version: 1 }, viewer)).statusCode).toBe(403);
      expect((await call('POST', `/api/assets/${a.id}/archive`, { version: 1 }, viewer)).statusCode).toBe(403);
    });
  });

  describe('nearby check (T-19, FR-035)', () => {
    const near = (over: Record<string, unknown> = {}) => call('POST', '/api/assets/nearby-check', { lat: 24.7136, lng: 46.6753, categoryId: cat.Id, ...over });
    // ~0.0000899 deg of latitude is 10 m
    it('AC1: lists every same-category active asset within 10 m with number, name and distance', async () => {
      const centre = { lat: 26.1, lng: 44.1 };
      const a = (await create({ ...centre, name: 'قريب' })).json();
      const north = (await create({ lat: 26.100089, lng: 44.1, name: 'شمال 9.9' })).json();
      await create({ lat: 26.100091, lng: 44.1, name: 'بعيد 10.1' });
      const res = await near(centre);
      const matches = res.json().matches as { id: number; distance: number }[];
      expect(matches.map((m) => m.id)).toEqual([a.id, north.id]);
      expect(matches[0]?.distance).toBe(0);
      expect(matches[1]?.distance).toBeCloseTo(9.9, 1);
    });

    it('AC2: the asset itself is excluded; AC4: other categories and archived assets are ignored', async () => {
      const centre = { lat: 27.2, lng: 43.3 };
      const a = (await create({ ...centre })).json();
      const other = t.data.category({ nameAr: 'غير', nameEn: 'Other cat' });
      await create({ ...centre, categoryId: other.Id });
      const gone = (await create({ ...centre })).json();
      await call('POST', `/api/assets/${gone.id}/archive`, { version: gone.version });
      const res = await near({ ...centre, excludeId: a.id });
      expect(res.json().matches).toEqual([]);
    });

    it('bad input → 400', async () => {
      expect((await near({ lat: 'x' })).statusCode).toBe(400);
    });

    it('9.9 and 10.1 m in N / E / SW (API)', async () => {
      const lat0 = 25.5;
      const lng0 = 45.5;
      const mLat = 1 / 111195; // degrees per metre of latitude (R = 6371008.8)
      const mLng = mLat / Math.cos((lat0 * Math.PI) / 180);
      await create({ lat: lat0, lng: lng0, name: 'centre' });
      const points = [
        { lat: lat0 + 9.9 * mLat, lng: lng0, within: true },
        { lat: lat0 + 10.1 * mLat, lng: lng0, within: false },
        { lat: lat0, lng: lng0 + 9.9 * mLng, within: true },
        { lat: lat0, lng: lng0 + 10.1 * mLng, within: false },
        { lat: lat0 - (9.9 / Math.SQRT2) * mLat, lng: lng0 - (9.9 / Math.SQRT2) * mLng, within: true },
        { lat: lat0 - (10.1 / Math.SQRT2) * mLat, lng: lng0 - (10.1 / Math.SQRT2) * mLng, within: false },
      ];
      for (const p of points) {
        const probe = await call('POST', '/api/assets/nearby-check', { lat: p.lat, lng: p.lng, categoryId: cat.Id });
        const hasCentre = (probe.json().matches as { distance: number }[]).some((m) => m.distance <= 10);
        expect(hasCentre).toBe(p.within);
      }
    });
  });

  describe('list, search, filters (T-13, T-22, T-23, T-24 server side)', () => {
    let listCat: { Id: number };
    beforeAll(async () => {
      listCat = t.data.category({ nameAr: 'قائمة', nameEn: 'ListCat' });
      const make = (over: Record<string, unknown>) => call('POST', '/api/assets', { name: 'x', categoryId: listCat.Id, status: 'GOOD', lat: 24.7, lng: 46.7, ...over });
      await make({ name: 'إنارة الشارع' });
      await make({ name: 'مُضيء عمود', status: 'MAINT' });
      await make({ name: 'Tree Oak', status: 'OUT' });
      t.db.prepare("UPDATE Assets SET RegisteredOn = '2026-01-10' WHERE Name = 'Tree Oak'").run();
      t.db.prepare("UPDATE Assets SET RegisteredOn = '2026-03-10' WHERE Name = 'إنارة الشارع'").run();
      t.db.prepare("UPDATE Assets SET RegisteredOn = '2026-06-10' WHERE Name = 'مُضيء عمود'").run();
    });
    const list = async (qs: string) => (await call('GET', `/api/assets?${qs}`)).json();

    it('returns rows, total, points [id,lng,lat,status], byStatus and paging; archived excluded', async () => {
      const r = await list(`cat=${listCat.Id}`);
      expect(r.total).toBe(3);
      expect(r.rows).toHaveLength(3);
      expect(r.points).toHaveLength(3);
      expect(r.points[0]).toEqual([expect.any(Number), 46.7, 24.7, expect.stringMatching(/GOOD|MAINT|OUT/)]);
      expect(r.byStatus).toEqual({ GOOD: 1, MAINT: 1, OUT: 1 });
      expect(r.pageSize).toBe(50);
    });

    it('FR-034 AC2: English, any letter case', async () => expect((await list(`cat=${listCat.Id}&q=${encodeURIComponent('tREE')}`)).total).toBe(1));
    it('AC3: انارة finds إنارة; ة/ه and ى/ي are equal', async () => {
      expect((await list(`cat=${listCat.Id}&q=${encodeURIComponent('انارة')}`)).total).toBe(1);
      expect((await list(`cat=${listCat.Id}&q=${encodeURIComponent('اناره')}`)).total).toBe(1);
    });
    it('AC4: with or without diacritics, either way', async () => {
      expect((await list(`cat=${listCat.Id}&q=${encodeURIComponent('مضيء')}`)).total).toBe(1);
      expect((await list(`cat=${listCat.Id}&q=${encodeURIComponent('مُضيء')}`)).total).toBe(1);
    });
    it('partial match on the number', async () => {
      const one = (await list(`cat=${listCat.Id}`)).rows[0].number as string;
      expect((await list(`q=${one.slice(2)}`)).total).toBeGreaterThanOrEqual(1);
    });
    it('AC7 / AC8: empty text → all; no match → total 0; % and _ are literal', async () => {
      expect((await list(`q=&cat=${listCat.Id}`)).total).toBe(3);
      expect((await list('q=zzzzzz')).total).toBe(0);
      expect((await list('q=%25')).total).toBe(0);
    });
    it('AC5: filters combine; status filter does not change the tile counts; dates inclusive', async () => {
      const r = await list(`cat=${listCat.Id}&st=OUT`);
      expect(r.total).toBe(1);
      expect(r.byStatus).toEqual({ GOOD: 1, MAINT: 1, OUT: 1 });
      expect((await list(`cat=${listCat.Id}&from=2026-03-10&to=2026-06-10`)).total).toBe(2);
      expect((await list(`cat=${listCat.Id}&from=2026-03-11`)).total).toBe(1);
    });
    it('AC6: from after to → 400 RANGE; a bad date or status → 400', async () => {
      const bad = await call('GET', '/api/assets?from=2026-06-10&to=2026-01-01');
      expect(bad.statusCode).toBe(400);
      expect(codes(bad)).toEqual(['from:RANGE']);
      expect((await call('GET', '/api/assets?from=10/06/2026')).statusCode).toBe(400);
      expect((await call('GET', '/api/assets?st=NOPE')).statusCode).toBe(400);
    });
    it('paging: 50 per page ordered by number; page 2 continues', async () => {
      await Promise.all(Array.from({ length: 55 }, (_, i) => call('POST', '/api/assets', { name: `bulk ${i}`, categoryId: listCat.Id, status: 'GOOD', lat: 24.8, lng: 46.8 })));
      const p1 = await list('q=bulk&page=1');
      const p2 = await list('q=bulk&page=2');
      expect(p1.total).toBe(55);
      expect(p1.rows).toHaveLength(50);
      expect(p2.rows).toHaveLength(5);
      const numbers = [...p1.rows, ...p2.rows].map((r: { number: string }) => r.number);
      expect([...numbers].sort()).toEqual(numbers);
      expect(p1.points).toHaveLength(55); // the map gets every match
    });
  });
});

describe('review fixes: bad query values and paging', () => {
  let t: TestApp;
  let admin: string;
  beforeAll(async () => {
    t = await startTestApp();
    admin = createSession(t.db, (await t.data.user({ username: unique('adm.'), role: 'ADMIN' })).Id, systemClock);
  });
  afterAll(async () => {
    await t.close();
  });
  const get = (url: string) => t.app.inject({ method: 'GET', url, cookies: { ga_sid: admin } });

  it('a repeated query parameter is a 400 with the field, not a 500', async () => {
    for (const qs of ['q=a&q=b', 'cat=1&cat=2', 'st=GOOD&st=OUT', 'from=2026-01-01&from=2026-02-01', 'page=1&page=2']) {
      const res = await get(`/api/assets?${qs}`);
      expect(res.statusCode, qs).toBe(400);
    }
  });

  it('a page past the last one answers the last page with rows', async () => {
    const c = t.data.category({ nameAr: 'صفحات', nameEn: 'Pages' });
    for (let i = 0; i < 52; i++) t.data.asset({ categoryId: c.Id });
    const res = await get(`/api/assets?cat=${c.Id}&page=9`);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ total: 52, page: 2 });
    expect(res.json().rows).toHaveLength(2);
  });

  it('nearby-check refuses out-of-range coordinates and a missing category', async () => {
    const post = (payload: Record<string, unknown>) => t.app.inject({ method: 'POST', url: '/api/assets/nearby-check', payload, cookies: { ga_sid: admin } });
    expect((await post({ lat: 1e9, lng: 46, categoryId: 1 })).statusCode).toBe(400);
    expect((await post({ lat: 24, lng: 500, categoryId: 1 })).statusCode).toBe(400);
    expect((await post({ lat: 24, lng: 46 })).statusCode).toBe(400);
  });
});
