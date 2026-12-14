import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { IDLE_LIMIT_MS, TOUCH_EVERY_MS, type Access } from '../../../src/server/auth/guard.ts';
import { createSession, hashToken } from '../../../src/server/auth/sessions.ts';
import type { Clock } from '../../../src/server/domain/clock.ts';
import { startTestApp, unique, type TestApp } from '../helpers/test-app.ts';

// T-05: P-01a server guard. FR-003 AC3–AC4, FR-005 AC2, FR-006 AC2, BR-01, BR-02, NFR-003, ADR-0007 (8 h idle).

/**
 * Every API route and who may call it. A new route makes the registry check below fail until it is added here,
 * so no route can ship without a reviewed policy. Test-only routes (/api/_test, P-13) are not part of the product.
 */
const EXPECTED: Record<string, Access> = {
  'GET /api/health': 'public',
  'POST /api/session': 'public',
  'DELETE /api/session': 'public',
  'GET /api/me': 'user',
  'GET /api/config': 'public',
  'GET /api/dashboard': 'user',
  'GET /api/users': 'admin',
  'POST /api/users': 'admin',
  'PATCH /api/users/:id': 'admin',
  'POST /api/users/:id/active': 'admin',
  'POST /api/users/:id/password': 'admin',
  'GET /api/categories': 'user',
  'POST /api/categories': 'admin',
  'PATCH /api/categories/:id': 'admin',
  'DELETE /api/categories/:id': 'admin',
  'GET /api/assets': 'user',
  'GET /api/assets/:id': 'user',
  'GET /api/images/:file': 'user',
  'POST /api/assets': 'admin',
  'PATCH /api/assets/:id': 'admin',
  'POST /api/assets/:id/archive': 'admin',
  'POST /api/assets/nearby-check': 'admin',
};

type Caller = 'anonymous' | 'viewer' | 'admin' | 'deactivated';
const CALLERS: Caller[] = ['anonymous', 'viewer', 'admin', 'deactivated'];

/** The answer each caller must get: `ok` means the guard let it through (whatever the handler then answers). */
function expected(access: Access, caller: Caller): 'ok' | 401 | 403 {
  if (access === 'public') return 'ok';
  if (caller === 'anonymous' || caller === 'deactivated') return 401;
  if (access === 'admin' && caller === 'viewer') return 403;
  return 'ok';
}

/** A clock the tests move forward. */
function movableClock(start = '2026-12-14T08:00:00.000Z') {
  let now = new Date(start).getTime();
  const clock: Clock = { now: () => new Date(now) };
  return { clock, advance: (ms: number) => (now += ms) };
}

describe('server guard', () => {
  let t: TestApp;
  const time = movableClock();
  beforeAll(async () => {
    t = await startTestApp({ clock: time.clock });
  });
  afterAll(async () => {
    await t.close();
  });

  async function sessionFor(caller: Exclude<Caller, 'anonymous'>): Promise<{ userId: number; token: string }> {
    const user = await t.data.user({ username: unique('guard.'), role: caller === 'admin' ? 'ADMIN' : 'VIEWER' });
    const token = createSession(t.db, user.Id, time.clock);
    if (caller === 'deactivated') t.db.prepare('UPDATE Users SET Active = 0 WHERE Id = ?').run(user.Id);
    return { userId: user.Id, token };
  }

  const call = (method: string, url: string, token?: string) =>
    t.app.inject({
      method: method as 'GET',
      url,
      ...(token ? { cookies: { ga_sid: token } } : {}),
      ...(method === 'GET' || method === 'DELETE' ? {} : { payload: {} }),
    });

  const productRoutes = () => t.app.routeRegistry.filter((r) => !r.url.startsWith('/api/_test/'));

  it('every API route has a reviewed access policy (registry = table)', () => {
    const actual = Object.fromEntries(productRoutes().map((r) => [`${r.method} ${r.url}`, r.access]));
    expect(actual).toEqual(EXPECTED);
  });

  it('a route without a policy stops the app from starting (fail closed)', async () => {
    const { default: Fastify } = await import('fastify');
    const { installGuard } = await import('../../../src/server/auth/guard.ts');
    const app = Fastify();
    installGuard(app, { db: t.db, clock: time.clock, cookieOptions: () => ({ path: '/', httpOnly: true, sameSite: 'strict', secure: false }) });
    await expect(app.register(async (api) => api.get('/api/forgotten', async () => ({})))).rejects.toThrow(/no access policy/);
    await app.close().catch(() => undefined);
  });

  describe('permission matrix: every route × {anonymous, Viewer, Admin, deactivated}', () => {
    // The Admin-only probe stands in for the management routes until T-06 adds them (FR-003 AC3–AC4).
    const routes = () => [...productRoutes(), ...t.app.routeRegistry.filter((r) => r.url === '/api/_test/admin-probe')];

    for (const caller of CALLERS) {
      it(`${caller}`, async () => {
        const rows: string[] = [];
        // One user per case (creating one costs a full password hash); a fresh session per route, because DELETE /session ends its own.
        const who = caller === 'anonymous' ? undefined : await sessionFor(caller);
        for (const route of routes()) {
          const token = who ? createSession(t.db, who.userId, time.clock) : undefined;
          const res = await call(route.method, route.url.replace(/:[^/]+/g, '1'), token);
          const want = expected(route.access, caller);
          const got = res.statusCode === 401 || res.statusCode === 403 ? res.statusCode : 'ok';
          // A public route may answer 401 for its own reasons (a failed sign-in), never with the guard's code.
          const guardCode = res.statusCode === 401 ? res.json<{ code: string }>().code === 'SESSION_ENDED' : res.statusCode === 403;
          const outcome = got === 'ok' || !guardCode ? 'ok' : got;
          rows.push(`${route.method} ${route.url}: ${String(outcome)}${outcome === want ? '' : ` (expected ${String(want)})`}`);
          if (want !== 'ok') expect(res.json()).toMatchObject({ code: want === 401 ? 'SESSION_ENDED' : 'FORBIDDEN', traceId: expect.any(String) });
        }
        expect(rows.filter((r) => r.includes('expected'))).toEqual([]);
      });
    }
  });

  it('FR-003 AC4: a Viewer change request sent straight to the server is refused with 403 and logged', async () => {
    const { userId, token } = await sessionFor('viewer');
    const res = await call('POST', '/api/_test/admin-probe', token);
    expect(res.statusCode).toBe(403);
    expect(res.headers['content-type']).toContain('application/problem+json');
    const logs = await t.readLogs();
    expect(logs.some((l) => l.event === 3004 && l.userId === userId)).toBe(true);
  });

  it('FR-005 AC2: a role change applies on the next request, both ways', async () => {
    const { userId, token } = await sessionFor('viewer');
    expect((await call('GET', '/api/_test/admin-probe', token)).statusCode).toBe(403);
    t.db.prepare("UPDATE Users SET Role = 'ADMIN' WHERE Id = ?").run(userId);
    expect((await call('GET', '/api/_test/admin-probe', token)).statusCode).toBe(200);
    expect((await call('GET', '/api/me', token)).json()).toMatchObject({ role: 'ADMIN' });
    t.db.prepare("UPDATE Users SET Role = 'VIEWER' WHERE Id = ?").run(userId);
    expect((await call('GET', '/api/_test/admin-probe', token)).statusCode).toBe(403);
  });

  it('FR-006 AC2: a deactivated user is refused at the next request, all their sessions end and the cookie is cleared', async () => {
    const { userId, token } = await sessionFor('viewer');
    const second = createSession(t.db, userId, time.clock);
    expect((await call('GET', '/api/me', token)).statusCode).toBe(200);
    t.db.prepare('UPDATE Users SET Active = 0 WHERE Id = ?').run(userId);

    const res = await call('GET', '/api/me', token);
    expect(res.statusCode).toBe(401);
    expect(res.json()).toMatchObject({ code: 'SESSION_ENDED' });
    expect(res.cookies.find((c) => c.name === 'ga_sid')?.value).toBe('');
    expect(t.db.prepare('SELECT COUNT(*) AS n FROM Sessions WHERE UserId = ?').get(userId)).toEqual({ n: 0 });

    // Reactivated, the old sessions stay ended: a new sign-in is needed.
    t.db.prepare('UPDATE Users SET Active = 1 WHERE Id = ?').run(userId);
    expect((await call('GET', '/api/me', second)).statusCode).toBe(401);
  });

  it('ADR-0007: a session idle for exactly 8 h still works; idle for longer it has ended and its row is gone', async () => {
    const { token } = await sessionFor('viewer');
    time.advance(IDLE_LIMIT_MS);
    expect((await call('GET', '/api/me', token)).statusCode).toBe(200);

    const { token: other } = await sessionFor('viewer');
    time.advance(IDLE_LIMIT_MS + 1000);
    const res = await call('GET', '/api/me', other);
    expect(res.statusCode).toBe(401);
    expect(res.json()).toMatchObject({ code: 'SESSION_ENDED' });
    expect(t.db.prepare('SELECT COUNT(*) AS n FROM Sessions WHERE TokenHash = ?').get(hashToken(other))).toEqual({ n: 0 });
  });

  it('activity keeps a session alive; LastSeenAt is written at most once a minute', async () => {
    const { token } = await sessionFor('viewer');
    const lastSeen = () => (t.db.prepare('SELECT LastSeenAt AS at FROM Sessions WHERE TokenHash = ?').get(hashToken(token)) as { at: string }).at;
    const created = lastSeen();

    time.advance(TOUCH_EVERY_MS - 1000);
    await call('GET', '/api/me', token);
    expect(lastSeen()).toBe(created);

    time.advance(1000);
    await call('GET', '/api/me', token);
    expect(lastSeen()).toBe(time.clock.now().toISOString());

    // Used every 7 hours, it outlives the 8 h limit counted from sign-in.
    for (let i = 0; i < 3; i += 1) {
      time.advance(7 * 60 * 60 * 1000);
      expect((await call('GET', '/api/me', token)).statusCode).toBe(200);
    }
  });

  it('an unknown or forged token is refused the same way as no token', async () => {
    for (const token of [undefined, 'forged-token', '']) {
      const res = await call('GET', '/api/me', token);
      expect(res.statusCode).toBe(401);
      expect(res.json()).toMatchObject({ code: 'SESSION_ENDED' });
    }
  });
});
