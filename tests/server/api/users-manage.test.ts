import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSession } from '../../../src/server/auth/sessions.ts';
import { systemClock } from '../../../src/server/domain/clock.ts';
import { setActive, updateUser } from '../../../src/server/domain/users.ts';
import { DEFAULT_TEST_PASSWORD } from '../../../src/server/testing/test-data.ts';
import { startTestApp, unique, type TestApp } from '../helpers/test-app.ts';

// T-07 FR-005 AC1/AC3–AC5, T-08 FR-006 AC1/AC3–AC5 + FR-009 AC1, T-09 FR-007 AC1/AC2/AC4; BR-02, BR-03, BR-05, BR-19; P-04, P-05.
const NEW_PASSWORD = 'violet harbor lantern quietly';

describe('users: edit, deactivate, reset password', () => {
  let t: TestApp;
  let me: { Id: number; Username: string; Version: number };
  let token: string;
  beforeAll(async () => {
    t = await startTestApp();
    me = await t.data.user({ username: unique('boss.'), role: 'ADMIN' });
    token = createSession(t.db, me.Id, systemClock);
  });
  afterAll(async () => {
    await t.close();
  });

  const call = (method: 'PATCH' | 'POST' | 'DELETE' | 'PUT', url: string, payload?: Record<string, unknown>, cookie = token) =>
    t.app.inject({ method, url, ...(payload === undefined ? {} : { payload }), cookies: { ga_sid: cookie } });
  const make = (role: 'ADMIN' | 'VIEWER' = 'VIEWER', extra: { active?: boolean } = {}) => t.data.user({ username: unique('u.'), role, ...extra });
  const row = (id: number) => t.db.prepare('SELECT * FROM Users WHERE Id = ?').get(id) as { FullName: string; Role: string; Active: number; Version: number; Username: string; PasswordHash: string };
  const signIn = (username: string, password: string) =>
    t.app.inject({ method: 'POST', url: '/api/session', payload: { username, password }, remoteAddress: `10.1.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` });

  describe('T-07 edit full name and role', () => {
    it('AC1: name and role are stored, the version goes up, the username stays', async () => {
      const u = await make();
      const res = await call('PATCH', `/api/users/${u.Id}`, { fullName: '  محمد القحطاني ', role: 'ADMIN', version: u.Version });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toMatchObject({ fullName: 'محمد القحطاني', role: 'ADMIN', username: u.Username, version: u.Version + 1 });
      expect(row(u.Id)).toMatchObject({ FullName: 'محمد القحطاني', Role: 'ADMIN' });
    });

    it('AC3: a username in the request is ignored; the username never changes', async () => {
      const u = await make();
      await call('PATCH', `/api/users/${u.Id}`, { fullName: 'x', role: 'VIEWER', version: u.Version, username: 'hacked' });
      expect(row(u.Id).Username).toBe(u.Username);
    });

    it('AC4: an own role change is refused (409 SELF_ACTION); an own name change is allowed', async () => {
      const refused = await call('PATCH', `/api/users/${me.Id}`, { fullName: 'Boss', role: 'VIEWER', version: row(me.Id).Version });
      expect(refused.statusCode).toBe(409);
      expect(refused.json()).toMatchObject({ code: 'SELF_ACTION' });
      expect(row(me.Id).Role).toBe('ADMIN');
      const ok = await call('PATCH', `/api/users/${me.Id}`, { fullName: 'Boss', role: 'ADMIN', version: row(me.Id).Version });
      expect(ok.statusCode).toBe(200);
    });

    it('AC5 / BR-19: empty, spaces-only and 101 characters are refused and the old value is kept', async () => {
      const u = await make();
      for (const [name, code] of [['', 'REQUIRED'], ['   ', 'REQUIRED'], ['ع'.repeat(101), 'TOO_LONG']] as const) {
        const res = await call('PATCH', `/api/users/${u.Id}`, { fullName: name, role: 'VIEWER', version: u.Version });
        expect(res.statusCode).toBe(400);
        expect(res.json().errors).toEqual([expect.objectContaining({ field: 'fullName', code })]);
      }
      expect(row(u.Id).FullName).toBe(u.Username);
      expect((await call('PATCH', `/api/users/${u.Id}`, { fullName: 'ع'.repeat(100), role: 'VIEWER', version: u.Version })).statusCode).toBe(200);
    });

    it('P-04: an old version → 409 STALE and nothing changes; unknown user → 404; bad role → 400', async () => {
      const u = await make();
      await call('PATCH', `/api/users/${u.Id}`, { fullName: 'first', role: 'VIEWER', version: u.Version });
      const stale = await call('PATCH', `/api/users/${u.Id}`, { fullName: 'second', role: 'VIEWER', version: u.Version });
      expect(stale.statusCode).toBe(409);
      expect(stale.json()).toMatchObject({ code: 'STALE' });
      expect(row(u.Id).FullName).toBe('first');
      expect((await call('PATCH', '/api/users/999999', { fullName: 'x', role: 'VIEWER', version: 1 })).statusCode).toBe(404);
      expect((await call('PATCH', '/api/users/abc', { fullName: 'x', role: 'VIEWER', version: 1 })).statusCode).toBe(404);
      expect((await call('PATCH', `/api/users/${u.Id}`, { fullName: 'x', role: 'OWNER', version: 2 })).statusCode).toBe(400);
    });

    it('BR-02 / FR-005 AC2: the new role applies at the user’s next request', async () => {
      const u = await make('VIEWER');
      const s = createSession(t.db, u.Id, systemClock);
      expect((await t.app.inject({ method: 'GET', url: '/api/users', cookies: { ga_sid: s } })).statusCode).toBe(403);
      await call('PATCH', `/api/users/${u.Id}`, { fullName: 'now admin', role: 'ADMIN', version: u.Version });
      expect((await t.app.inject({ method: 'GET', url: '/api/users', cookies: { ga_sid: s } })).statusCode).toBe(200);
    });

    it('BR-03 / P-05: the last active Admin cannot become a Viewer (service level, actor is someone else)', async () => {
      const only = await t.data.user({ username: unique('solo.'), role: 'ADMIN' });
      t.db.prepare("UPDATE Users SET Active = 0 WHERE Role = 'ADMIN' AND Id <> ?").run(only.Id);
      expect(() => updateUser(t.db, systemClock, -1, only.Id, { fullName: 'x', role: 'VIEWER', version: row(only.Id).Version })).toThrowError(expect.objectContaining({ code: 'LAST_ADMIN' }));
      expect(row(only.Id).Role).toBe('ADMIN');
      t.db.prepare('UPDATE Users SET Active = 1 WHERE Id = ?').run(me.Id);
    });
  });

  describe('T-08 deactivate and reactivate', () => {
    it('AC1 / AC3: deactivated user cannot sign in; reactivated signs in with the old password', async () => {
      const u = await make();
      const off = await call('POST', `/api/users/${u.Id}/active`, { active: false, version: u.Version });
      expect(off.statusCode).toBe(200);
      expect(off.json()).toMatchObject({ active: false, version: u.Version + 1 });
      expect((await signIn(u.Username, DEFAULT_TEST_PASSWORD)).statusCode).toBe(401);
      const on = await call('POST', `/api/users/${u.Id}/active`, { active: true, version: u.Version + 1 });
      expect(on.json()).toMatchObject({ active: true });
      expect((await signIn(u.Username, DEFAULT_TEST_PASSWORD)).statusCode).toBe(200);
    });

    it('the user’s sessions are deleted in the same step, and their open session gets 401 (FR-006 AC2)', async () => {
      const u = await make('ADMIN');
      const s = createSession(t.db, u.Id, systemClock);
      expect((await t.app.inject({ method: 'GET', url: '/api/me', cookies: { ga_sid: s } })).statusCode).toBe(200);
      await call('POST', `/api/users/${u.Id}/active`, { active: false, version: u.Version });
      expect(t.db.prepare('SELECT COUNT(*) AS n FROM Sessions WHERE UserId = ?').get(u.Id)).toMatchObject({ n: 0 });
      expect((await t.app.inject({ method: 'GET', url: '/api/me', cookies: { ga_sid: s } })).statusCode).toBe(401);
    });

    it('AC4: own deactivation → 409 SELF_ACTION', async () => {
      const res = await call('POST', `/api/users/${me.Id}/active`, { active: false, version: row(me.Id).Version });
      expect(res.statusCode).toBe(409);
      expect(res.json()).toMatchObject({ code: 'SELF_ACTION' });
      expect(row(me.Id).Active).toBe(1);
    });

    it('AC5 / BR-03: deactivating the last active Admin → LAST_ADMIN, nothing changes, sessions kept', async () => {
      const only = await t.data.user({ username: unique('last.'), role: 'ADMIN' });
      t.db.prepare("UPDATE Users SET Active = 0 WHERE Role = 'ADMIN' AND Id <> ?").run(only.Id);
      const s = createSession(t.db, only.Id, systemClock);
      expect(() => setActive(t.db, systemClock, -1, only.Id, { active: false, version: row(only.Id).Version })).toThrowError(expect.objectContaining({ code: 'LAST_ADMIN' }));
      expect(row(only.Id).Active).toBe(1);
      expect((await t.app.inject({ method: 'GET', url: '/api/me', cookies: { ga_sid: s } })).statusCode).toBe(200);
      t.db.prepare('UPDATE Users SET Active = 1 WHERE Id = ?').run(me.Id);
    });

    it('P-04: stale version → 409 STALE; bad body → 400', async () => {
      const u = await make();
      expect((await call('POST', `/api/users/${u.Id}/active`, { active: false, version: 99 })).json()).toMatchObject({ code: 'STALE' });
      expect((await call('POST', `/api/users/${u.Id}/active`, { version: u.Version })).statusCode).toBe(400);
      expect((await call('POST', `/api/users/${u.Id}/active`, { active: 'no', version: u.Version })).statusCode).toBe(400);
    });

    it('FR-009 AC1: there is no way to delete a user (404 / 405)', async () => {
      const u = await make();
      for (const method of ['DELETE', 'PUT'] as const) {
        const res = await call(method, `/api/users/${u.Id}`);
        expect([404, 405]).toContain(res.statusCode);
      }
      expect(row(u.Id)).toBeDefined();
    });

    it('parallel: two Admins deactivate each other at the same time → at least one active Admin remains', async () => {
      for (let i = 0; i < 5; i++) {
        t.db.prepare("UPDATE Users SET Active = 0 WHERE Role = 'ADMIN'").run();
        const a = await make('ADMIN');
        const b = await make('ADMIN');
        const sa = createSession(t.db, a.Id, systemClock);
        const sb = createSession(t.db, b.Id, systemClock);
        await Promise.all([
          call('POST', `/api/users/${b.Id}/active`, { active: false, version: b.Version }, sa),
          call('POST', `/api/users/${a.Id}/active`, { active: false, version: a.Version }, sb),
        ]);
        expect(t.db.prepare("SELECT COUNT(*) AS n FROM Users WHERE Role = 'ADMIN' AND Active = 1").get()).toMatchObject({ n: 1 });
      }
      t.db.prepare('UPDATE Users SET Active = 1 WHERE Id = ?').run(me.Id);
    });

    it('parallel: two Admins demote each other at the same time → at least one active Admin remains', async () => {
      for (let i = 0; i < 5; i++) {
        t.db.prepare("UPDATE Users SET Active = 0 WHERE Role = 'ADMIN'").run();
        const a = await make('ADMIN');
        const b = await make('ADMIN');
        const sa = createSession(t.db, a.Id, systemClock);
        const sb = createSession(t.db, b.Id, systemClock);
        await Promise.all([
          call('PATCH', `/api/users/${b.Id}`, { fullName: 'b', role: 'VIEWER', version: b.Version }, sa),
          call('PATCH', `/api/users/${a.Id}`, { fullName: 'a', role: 'VIEWER', version: a.Version }, sb),
        ]);
        expect(t.db.prepare("SELECT COUNT(*) AS n FROM Users WHERE Role = 'ADMIN' AND Active = 1").get()).toMatchObject({ n: 1 });
      }
      t.db.prepare('UPDATE Users SET Active = 1 WHERE Id = ?').run(me.Id);
    });
  });

  describe('T-09 reset password', () => {
    it('AC1: the old password stops working and the new one works; sessions are kept', async () => {
      const u = await make();
      const s = createSession(t.db, u.Id, systemClock);
      const res = await call('POST', `/api/users/${u.Id}/password`, { password: NEW_PASSWORD, version: u.Version });
      expect(res.statusCode).toBe(200);
      expect(JSON.stringify(res.json())).not.toMatch(/hash|violet/i);
      expect((await signIn(u.Username, DEFAULT_TEST_PASSWORD)).statusCode).toBe(401);
      expect((await signIn(u.Username, NEW_PASSWORD)).statusCode).toBe(200);
      expect((await t.app.inject({ method: 'GET', url: '/api/me', cookies: { ga_sid: s } })).statusCode).toBe(200);
    });

    it('AC4: an own reset → 409 SELF_ACTION and the password is unchanged', async () => {
      const before = row(me.Id).PasswordHash;
      const res = await call('POST', `/api/users/${me.Id}/password`, { password: NEW_PASSWORD, version: row(me.Id).Version });
      expect(res.statusCode).toBe(409);
      expect(res.json()).toMatchObject({ code: 'SELF_ACTION' });
      expect(row(me.Id).PasswordHash).toBe(before);
    });

    it('the password policy applies (15–128, not trimmed, blocklist) and a refusal changes nothing', async () => {
      const u = await make();
      const before = row(u.Id).PasswordHash;
      for (const [password, code] of [['', 'REQUIRED'], ['a'.repeat(14), 'TOO_SHORT'], ['a'.repeat(129), 'TOO_LONG'], ['1a2a3a4a5a6a7a8a', 'COMMON_PASSWORD']] as const) {
        const res = await call('POST', `/api/users/${u.Id}/password`, { password, version: u.Version });
        expect(res.statusCode).toBe(400);
        expect(res.json().errors).toEqual([expect.objectContaining({ field: 'password', code })]);
      }
      expect(row(u.Id).PasswordHash).toBe(before);
      const spaced = `  ${'k'.repeat(13)}  `;
      expect((await call('POST', `/api/users/${u.Id}/password`, { password: spaced, version: u.Version })).statusCode).toBe(200);
      expect((await signIn(u.Username, spaced)).statusCode).toBe(200);
    });

    it('P-04 stale version → 409; the log has who and whom but no password (P-12)', async () => {
      const u = await make();
      expect((await call('POST', `/api/users/${u.Id}/password`, { password: NEW_PASSWORD, version: 77 })).json()).toMatchObject({ code: 'STALE' });
      await call('POST', `/api/users/${u.Id}/password`, { password: NEW_PASSWORD, version: u.Version });
      const logs = await t.readLogs();
      const entry = logs.find((l) => l.event === 4004 && l.userId === u.Id);
      expect(entry).toMatchObject({ by: me.Id });
      expect(JSON.stringify(logs)).not.toContain(NEW_PASSWORD);
    });
  });

  it('a Viewer gets 403 on every change route', async () => {
    const v = await make('VIEWER');
    const s = createSession(t.db, v.Id, systemClock);
    const u = await make();
    expect((await call('PATCH', `/api/users/${u.Id}`, { fullName: 'x', role: 'VIEWER', version: 1 }, s)).statusCode).toBe(403);
    expect((await call('POST', `/api/users/${u.Id}/active`, { active: false, version: 1 }, s)).statusCode).toBe(403);
    expect((await call('POST', `/api/users/${u.Id}/password`, { password: NEW_PASSWORD, version: 1 }, s)).statusCode).toBe(403);
  });
});
