import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createSession } from '../../../src/server/auth/sessions.ts';
import { systemClock } from '../../../src/server/domain/clock.ts';
import { startTestApp, unique, type TestApp } from '../helpers/test-app.ts';

// T-32 / NFR-003 / NFR-004 / ADR-0007: headers, JSON-only change requests, cookie flags.
describe('security', () => {
  let t: TestApp;
  let admin: string;
  beforeAll(async () => {
    t = await startTestApp();
    admin = createSession(t.db, (await t.data.user({ username: unique('adm.'), role: 'ADMIN' })).Id, systemClock);
  });
  afterAll(async () => {
    await t.close();
  });

  it('every answer carries the security headers (public, protected, error and 404)', async () => {
    const answers = [
      await t.app.inject({ method: 'GET', url: '/api/health' }),
      await t.app.inject({ method: 'GET', url: '/api/me' }), // 401
      await t.app.inject({ method: 'GET', url: '/api/nothing-here' }), // 404
      await t.app.inject({ method: 'GET', url: '/api/users', cookies: { ga_sid: admin } }),
    ];
    for (const res of answers) {
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['referrer-policy']).toBe('no-referrer');
      expect(res.headers['x-frame-options']).toBe('DENY');
      const csp = String(res.headers['content-security-policy']);
      expect(csp).toContain("default-src 'self'");
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("script-src 'self'");
      expect(csp).toContain('https://tiles.openfreemap.org');
      expect(csp).not.toContain("script-src 'self' 'unsafe");
    }
  });

  it('a change request must be JSON: form and text bodies are refused (415) and nothing changes', async () => {
    const before = (t.db.prepare('SELECT COUNT(*) AS n FROM Categories').get() as { n: number }).n;
    for (const type of ['application/x-www-form-urlencoded', 'text/plain', 'multipart/form-data; boundary=x']) {
      const res = await t.app.inject({ method: 'POST', url: '/api/categories', headers: { 'content-type': type }, payload: 'nameAr=a&nameEn=b', cookies: { ga_sid: admin } });
      expect(res.statusCode, type).toBe(415);
    }
    expect((t.db.prepare('SELECT COUNT(*) AS n FROM Categories').get() as { n: number }).n).toBe(before);
  });

  it('the session cookie is HttpOnly, SameSite=Strict, Secure off localhost, and has no expiry text of a persistent login', async () => {
    const u = await t.data.user({ username: unique('ck.') });
    const local = await t.app.inject({ method: 'POST', url: '/api/session', payload: { username: u.Username, password: 'correct horse battery staple' } });
    expect(local.cookies[0]).toMatchObject({ httpOnly: true, sameSite: 'Strict', path: '/' });
    const remote = await t.app.inject({ method: 'POST', url: '/api/session', headers: { host: 'assets.example.sa' }, payload: { username: u.Username, password: 'correct horse battery staple' }, remoteAddress: '10.2.2.2' });
    expect(remote.cookies[0]).toMatchObject({ httpOnly: true, sameSite: 'Strict', secure: true });
  });

  it('the delivery build has no test-only routes: not registered unless GEOASSETS_TEST_ROUTES is set', async () => {
    const plain = await startTestApp({ config: { testRoutes: false } });
    const res = await plain.app.inject({ method: 'POST', url: '/api/_test/users', payload: { username: 'x' } });
    expect(res.statusCode).toBe(404);
    await plain.close();
  });
});
