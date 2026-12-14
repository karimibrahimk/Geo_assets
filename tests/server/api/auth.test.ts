import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { hashToken } from '../../../src/server/auth/sessions.ts';
import { DEFAULT_TEST_PASSWORD } from '../../../src/server/testing/test-data.ts';
import { startTestApp, unique, type TestApp } from '../helpers/test-app.ts';

// T-04: FR-001 AC2–AC5, BR-05, BR-17, ADR-0007 (sessions, throttling, cookie), P-08.
const PASSWORD = DEFAULT_TEST_PASSWORD;

describe('sign in and sign out', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await startTestApp();
  });
  afterAll(async () => {
    await t.close();
  });

  const signIn = (username: string, password: string, remoteAddress = '10.0.0.1') =>
    t.app.inject({ method: 'POST', url: '/api/session', payload: { username, password }, remoteAddress });

  const cookieOf = (res: { cookies: { name: string; value: string; secure?: boolean }[] }) => res.cookies.find((c) => c.name === 'ga_sid');

  it('AC2: username in any letter case with surrounding spaces + exact password → signed in with the role', async () => {
    const name = unique('Sara.');
    await t.data.user({ username: name, role: 'ADMIN', fullName: 'سارة أحمد' });
    const res = await signIn(`  ${name.toUpperCase()} `, PASSWORD);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ username: name, fullName: 'سارة أحمد', role: 'ADMIN' });

    const cookie = res.cookies.find((c) => c.name === 'ga_sid');
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Strict', path: '/' });
    expect(cookie?.value).toMatch(/^[A-Za-z0-9_-]{43}$/); // 256-bit token

    const me = await t.app.inject({ method: 'GET', url: '/api/me', cookies: { ga_sid: cookie?.value ?? '' } });
    expect(me.statusCode).toBe(200);
    expect(me.json()).toMatchObject({ username: name, role: 'ADMIN' });
  });

  it('only the SHA-256 of the token is stored (ADR-0007)', async () => {
    const name = unique('hash');
    await t.data.user({ username: name });
    const token = cookieOf(await signIn(name, PASSWORD))?.value ?? '';
    const stored = t.db.prepare('SELECT TokenHash FROM Sessions WHERE TokenHash = ?').get(hashToken(token)) as { TokenHash: Uint8Array } | undefined;
    expect(stored).toBeDefined();
    const all = t.db.prepare('SELECT TokenHash FROM Sessions').all() as { TokenHash: Uint8Array }[];
    expect(all.some((r) => Buffer.from(r.TokenHash).toString('base64url') === token)).toBe(false);
  });

  it('AC3: a password that differs only in letter case, or has an added space, is refused', async () => {
    const name = unique('case');
    await t.data.user({ username: name });
    expect((await signIn(name, PASSWORD.toUpperCase())).statusCode).toBe(401);
    expect((await signIn(name, `${PASSWORD} `)).statusCode).toBe(401);
    expect((await signIn(name, ` ${PASSWORD}`)).statusCode).toBe(401);
  });

  it('AC4: wrong username, wrong password and a deactivated account get one identical answer', async () => {
    const name = unique('same');
    const off = unique('off');
    await t.data.user({ username: name });
    await t.data.user({ username: off, active: false });
    const answers = await Promise.all([signIn(unique('nobody'), PASSWORD), signIn(name, 'wrong password here!'), signIn(off, PASSWORD)]);
    for (const res of answers) {
      expect(res.statusCode).toBe(401);
      const { code, title, status } = res.json<Record<string, unknown>>();
      expect({ code, title, status }).toEqual({ code: 'SIGNIN_FAILED', title: 'SIGNIN_FAILED', status: 401 });
      expect(cookieOf(res)).toBeUndefined();
    }
  });

  it('throttling: the 11th attempt in 15 minutes is refused with the same message, even with the right password', async () => {
    const name = unique('slow');
    await t.data.user({ username: name });
    for (let i = 0; i < 10; i++) expect((await signIn(name, `wrong ${i}`, '10.9.9.9')).statusCode).toBe(401);
    const blocked = await signIn(name, PASSWORD, '10.9.9.9');
    expect(blocked.statusCode).toBe(401);
    expect(blocked.json<{ code: string }>().code).toBe('SIGNIN_FAILED');
    // Another address is not blocked by someone else's failures.
    expect((await signIn(name, PASSWORD, '10.9.9.10')).statusCode).toBe(200);
    expect((await t.readLogs()).some((l) => l.event === 3002)).toBe(true);
  });

  it('AC5: after sign-out the old session no longer works and the row is gone', async () => {
    const name = unique('out');
    await t.data.user({ username: name });
    const token = cookieOf(await signIn(name, PASSWORD))?.value ?? '';
    const out = await t.app.inject({ method: 'DELETE', url: '/api/session', cookies: { ga_sid: token } });
    expect(out.statusCode).toBe(204);
    expect(out.cookies.find((c) => c.name === 'ga_sid')?.value).toBe('');
    const me = await t.app.inject({ method: 'GET', url: '/api/me', cookies: { ga_sid: token } });
    expect(me.statusCode).toBe(401);
    expect(me.json<{ code: string }>().code).toBe('SESSION_ENDED');
    expect(t.db.prepare('SELECT 1 FROM Sessions WHERE TokenHash = ?').get(hashToken(token))).toBeUndefined();
  });

  it('without a session, /me answers 401 SESSION_ENDED', async () => {
    const res = await t.app.inject({ method: 'GET', url: '/api/me' });
    expect(res.statusCode).toBe(401);
    expect(res.json<{ code: string }>().code).toBe('SESSION_ENDED');
  });

  it('empty fields are a 400 with field codes (BR-19); a non-JSON body is refused (CSRF, ADR-0007)', async () => {
    const empty = await signIn('   ', '');
    expect(empty.statusCode).toBe(400);
    expect(empty.json()).toMatchObject({
      code: 'VALIDATION',
      errors: [
        { field: 'username', code: 'REQUIRED' },
        { field: 'password', code: 'REQUIRED' },
      ],
    });
    const form = await t.app.inject({
      method: 'POST',
      url: '/api/session',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      payload: 'username=a&password=b',
    });
    expect(form.statusCode).toBe(415);
    expect(form.json<{ code: string }>().code).toBe('UNSUPPORTED_MEDIA');
    const text = await t.app.inject({ method: 'POST', url: '/api/session', headers: { 'content-type': 'text/plain' }, payload: '{}' });
    expect(text.statusCode).toBe(415);
  });

  it('the cookie is Secure when the host is not localhost', async () => {
    const name = unique('secure');
    await t.data.user({ username: name });
    const res = await t.app.inject({
      method: 'POST',
      url: '/api/session',
      headers: { host: 'geoassets.example' },
      payload: { username: name, password: PASSWORD },
    });
    expect(cookieOf(res)?.secure).toBe(true);
  });

  it('passwords and session tokens never reach the logs', async () => {
    const name = unique('logs');
    await t.data.user({ username: name });
    const token = cookieOf(await signIn(name, PASSWORD))?.value ?? '';
    await signIn(name, 'a different secret phrase');
    await t.app.inject({ method: 'GET', url: '/api/me', cookies: { ga_sid: token } });
    const logs = JSON.stringify(await t.readLogs());
    expect(logs).not.toContain(PASSWORD);
    expect(logs).not.toContain('a different secret phrase');
    expect(logs).not.toContain(token);
    expect(logs).toContain('"event":3000');
    expect(logs).toContain('"event":3001');
  });
});
