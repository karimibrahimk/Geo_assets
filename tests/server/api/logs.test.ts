import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSession } from '../../../src/server/auth/sessions.ts';
import { systemClock } from '../../../src/server/domain/clock.ts';
import { LogEvents } from '../../../src/server/logging/log-events.ts';
import { DEFAULT_TEST_PASSWORD } from '../../../src/server/testing/test-data.ts';
import { startTestApp, unique, type TestApp } from '../helpers/test-app.ts';

// T-31 / NFR-008 / ADR-0011 / P-12: the events are written with fixed ids and no secret reaches a log line.
describe('logs', () => {
  let t: TestApp;
  let adminToken: string;
  let adminId: number;
  beforeAll(async () => {
    t = await startTestApp();
    const admin = await t.data.user({ username: unique('adm.'), role: 'ADMIN' });
    adminId = admin.Id;
    adminToken = createSession(t.db, admin.Id, systemClock);
  });
  afterAll(async () => {
    await t.close();
  });
  const call = (method: 'POST' | 'PATCH' | 'GET', url: string, payload?: Record<string, unknown>, token = adminToken) =>
    t.app.inject({ method, url, ...(payload ? { payload } : {}), cookies: { ga_sid: token } });

  it('writes the security, user-change and concurrency events; no password, cookie, session id or key appears', async () => {
    const secretPassword = 'violet harbor lantern quietly';
    const viewer = await t.data.user({ username: unique('vw.'), role: 'VIEWER' });
    const viewerToken = createSession(t.db, viewer.Id, systemClock);

    await t.app.inject({ method: 'POST', url: '/api/session', payload: { username: viewer.Username, password: 'wrong password entirely' } }); // failure
    await t.app.inject({ method: 'POST', url: '/api/session', payload: { username: viewer.Username, password: DEFAULT_TEST_PASSWORD } }); // success
    await call('GET', '/api/users', undefined, viewerToken); // refused permission
    const created = (await call('POST', '/api/users', { username: unique('new.'), fullName: 'اسم', role: 'VIEWER', password: secretPassword })).json() as { id: number; version: number };
    await call('POST', `/api/users/${created.id}/password`, { password: `${secretPassword} again`, version: created.version });
    await call('POST', `/api/users/${created.id}/active`, { active: false, version: created.version + 1 });
    await call('PATCH', `/api/users/${created.id}`, { fullName: 'late', role: 'VIEWER', version: 1 }); // stale

    const logs = await t.readLogs();
    const events = new Set(logs.map((l) => l.event));
    for (const id of [LogEvents.SignInFailed, LogEvents.SignInSucceeded, LogEvents.AccessDenied, LogEvents.UserCreated, LogEvents.PasswordReset, LogEvents.UserDeactivated, LogEvents.ConcurrencyRefused]) {
      expect(events, `event ${id}`).toContain(id);
    }
    expect(logs.find((l) => l.event === LogEvents.UserCreated)).toMatchObject({ by: adminId });
    expect(logs.find((l) => l.event === LogEvents.AccessDenied)).toMatchObject({ userId: viewer.Id });

    const text = JSON.stringify(logs);
    for (const secret of [secretPassword, 'wrong password entirely', DEFAULT_TEST_PASSWORD, adminToken, viewerToken, 'ga_sid=']) {
      expect(text, `must not contain ${secret.slice(0, 12)}…`).not.toContain(secret);
    }
    // the stored token hash is not a log value either
    expect(text).not.toMatch(/pbkdf2-sha512\$/);
  });

  it('every request line has a request id', async () => {
    await t.app.inject({ method: 'GET', url: '/api/health' });
    const logs = await t.readLogs();
    const requestLines = logs.filter((l) => typeof l.msg === 'string' && l.msg.includes('request'));
    expect(requestLines.length).toBeGreaterThan(0);
    expect(requestLines.every((l) => l.reqId)).toBe(true);
  });
});
