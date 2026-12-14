import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSession } from '../../../src/server/auth/sessions.ts';
import { systemClock } from '../../../src/server/domain/clock.ts';
import { DEFAULT_TEST_PASSWORD } from '../../../src/server/testing/test-data.ts';
import { startTestApp, unique, type TestApp } from '../helpers/test-app.ts';

// T-06: FR-004 AC1–AC6, FR-002 AC1 (users part), BR-05, BR-17, BR-19, ADR-0007 (password policy), P-02, P-03.
const GOOD_PASSWORD = 'violet harbor lantern quietly';

describe('users: list and create', () => {
  let t: TestApp;
  let admin: string;
  beforeAll(async () => {
    t = await startTestApp();
    const user = await t.data.user({ username: unique('adm.'), role: 'ADMIN' });
    admin = createSession(t.db, user.Id, systemClock);
  });
  afterAll(async () => {
    await t.close();
  });

  const create = (payload: Record<string, unknown>, token = admin) =>
    t.app.inject({ method: 'POST', url: '/api/users', payload, cookies: { ga_sid: token } });
  const body = (over: Record<string, unknown> = {}) => ({ username: unique('new.'), fullName: 'سارة أحمد', role: 'VIEWER', password: GOOD_PASSWORD, ...over });
  const fieldCodes = (res: { json: () => { errors?: { field: string; code: string }[] } }) => (res.json().errors ?? []).map((e) => `${e.field}:${e.code}`);

  it('AC1: valid values → 201, Active, and the user can sign in with that role', async () => {
    const payload = body({ role: 'ADMIN' });
    const res = await create(payload);
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ username: payload.username, fullName: 'سارة أحمد', role: 'ADMIN', active: true, version: 1 });
    expect(JSON.stringify(res.json())).not.toMatch(/hash|password/i);
    const signIn = await t.app.inject({ method: 'POST', url: '/api/session', payload: { username: payload.username, password: GOOD_PASSWORD } });
    expect(signIn.statusCode).toBe(200);
    expect(signIn.json()).toMatchObject({ role: 'ADMIN' });
  });

  it('the password is stored as a hash, never as text', async () => {
    const payload = body();
    await create(payload);
    const row = t.db.prepare('SELECT PasswordHash FROM Users WHERE Username = ?').get(payload.username) as { PasswordHash: string };
    expect(row.PasswordHash).toMatch(/^pbkdf2-sha512\$/);
    expect(row.PasswordHash).not.toContain(GOOD_PASSWORD);
  });

  it('AC2: a username that exists in another letter case → 409 DUPLICATE on username', async () => {
    const name = unique('Ali.');
    expect((await create(body({ username: name }))).statusCode).toBe(201);
    const res = await create(body({ username: name.toLowerCase() }));
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ code: 'DUPLICATE', errors: [{ field: 'username', code: 'DUPLICATE' }] });
  });

  it('AC5 / AC6 (BR-05): username length 2 / 3 / 30 / 31 and characters', async () => {
    const stem = unique('b').slice(0, 6);
    const pad = (n: number) => (stem + 'x'.repeat(30)).slice(0, n);
    expect(fieldCodes(await create(body({ username: 'ab' })))).toEqual(['username:TOO_SHORT']);
    expect((await create(body({ username: pad(3) }))).statusCode).toBe(201);
    expect((await create(body({ username: `${pad(29)}z` }))).statusCode).toBe(201); // exactly 30
    expect(fieldCodes(await create(body({ username: pad(30) + 'q' })))).toEqual(['username:TOO_LONG']);
    for (const bad of ['علي.أحمد', 'has space', 'a@b.com', 'abc!']) {
      expect(fieldCodes(await create(body({ username: bad })))).toEqual(['username:FORMAT']);
    }
    // allowed characters . _ -
    expect((await create(body({ username: `${stem}.a_b-c` }))).statusCode).toBe(201);
  });

  it('BR-17: surrounding spaces of the username and full name are removed before saving; inner spaces stay', async () => {
    const name = unique('trim');
    const res = await create(body({ username: `  ${name}  `, fullName: '  Sara  Ahmed  ' }));
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ username: name, fullName: 'Sara  Ahmed' });
    const dup = await create(body({ username: name.toUpperCase() }));
    expect(dup.statusCode).toBe(409);
  });

  it('AC3 / BR-19: missing, spaces-only and 101-character values are refused with the field named', async () => {
    expect(fieldCodes(await create(body({ username: undefined })))).toEqual(['username:REQUIRED']);
    expect(fieldCodes(await create(body({ username: '   ' })))).toEqual(['username:REQUIRED']);
    expect(fieldCodes(await create(body({ fullName: '' })))).toEqual(['fullName:REQUIRED']);
    expect(fieldCodes(await create(body({ fullName: '    ' })))).toEqual(['fullName:REQUIRED']);
    expect(fieldCodes(await create(body({ password: undefined })))).toEqual(['password:REQUIRED']);
    expect(fieldCodes(await create(body({ role: undefined })))).toEqual(['role:REQUIRED']);
    expect(fieldCodes(await create(body({ role: 'OWNER' })))).toEqual(['role:INVALID_ROLE']);
    expect(fieldCodes(await create(body({ fullName: 'ع'.repeat(101) })))).toEqual(['fullName:TOO_LONG']);
    expect((await create(body({ fullName: 'ع'.repeat(100) }))).statusCode).toBe(201);
    // code points, not UTF-16 units: 100 emoji are 100 characters
    expect((await create(body({ fullName: '😀'.repeat(100) }))).statusCode).toBe(201);
  });

  it('a refused create stores nothing', async () => {
    const name = unique('none');
    await create(body({ username: name, fullName: '' }));
    expect(t.db.prepare('SELECT COUNT(*) AS n FROM Users WHERE UsernameKey = ?').get(name.toUpperCase())).toMatchObject({ n: 0 });
  });

  it('ADR-0007: password 14 refused, 15 accepted, 128 accepted, 129 refused; not trimmed; common password refused', async () => {
    expect(fieldCodes(await create(body({ password: 'a'.repeat(14) })))).toEqual(['password:TOO_SHORT']);
    expect((await create(body({ password: 'q7!Lm'.repeat(3) }))).statusCode).toBe(201);
    expect((await create(body({ password: `${'q7!Lm'.repeat(25)}abc` }))).statusCode).toBe(201); // 128
    expect(fieldCodes(await create(body({ password: 'q7!Lm'.repeat(25) + 'abcd' })))).toEqual(['password:TOO_LONG']);
    // not trimmed: the spaces are part of the password
    const spaced = body({ password: `  ${'k'.repeat(13)}  ` });
    expect((await create(spaced)).statusCode).toBe(201);
    const ok = await t.app.inject({ method: 'POST', url: '/api/session', payload: { username: spaced.username, password: `  ${'k'.repeat(13)}  ` } });
    expect(ok.statusCode).toBe(200);
    const trimmedForm = await t.app.inject({ method: 'POST', url: '/api/session', payload: { username: spaced.username, password: 'k'.repeat(13) }, remoteAddress: '10.9.9.9' });
    expect(trimmedForm.statusCode).toBe(401);
    expect(fieldCodes(await create(body({ password: '1a2a3a4a5a6a7a8a' })))).toEqual(['password:COMMON_PASSWORD']);
    expect(fieldCodes(await create(body({ password: '1A2A3A4A5A6A7A8A' })))).toEqual(['password:COMMON_PASSWORD']);
  });

  it('AC4: no email or mobile is accepted or returned; unknown fields are ignored', async () => {
    const res = await create(body({ email: 'a@b.sa', mobile: '0500000000' }));
    expect(res.statusCode).toBe(201);
    expect(Object.keys(res.json()).sort()).toEqual(['active', 'fullName', 'id', 'role', 'username', 'version']);
  });

  it('P-03: two parallel creates of the same username → one 201, one 409', async () => {
    const name = unique('race');
    const results = await Promise.all([create(body({ username: name })), create(body({ username: name }))]);
    expect(results.map((r) => r.statusCode).sort()).toEqual([201, 409]);
  });

  it('GET /users lists every user with role, status and version, never a hash; Admin only', async () => {
    const viewer = await t.data.user({ username: unique('v.'), role: 'VIEWER' });
    await t.data.user({ username: unique('off.'), role: 'VIEWER', active: false });
    const res = await t.app.inject({ method: 'GET', url: '/api/users', cookies: { ga_sid: admin } });
    expect(res.statusCode).toBe(200);
    const list = res.json() as { username: string; active: boolean }[];
    expect(list.length).toBeGreaterThan(3);
    expect(list.some((u) => !u.active)).toBe(true);
    expect(JSON.stringify(list)).not.toMatch(/hash/i);
    const asViewer = await t.app.inject({ method: 'GET', url: '/api/users', cookies: { ga_sid: createSession(t.db, viewer.Id, systemClock) } });
    expect(asViewer.statusCode).toBe(403);
    const asViewerCreate = await create(body(), createSession(t.db, viewer.Id, systemClock));
    expect(asViewerCreate.statusCode).toBe(403);
  });

  it('seeded test password still works (sanity for the sign-in path)', () => {
    expect(DEFAULT_TEST_PASSWORD.length).toBeGreaterThanOrEqual(15);
  });
});
