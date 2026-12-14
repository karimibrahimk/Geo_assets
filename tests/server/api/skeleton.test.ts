import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp, type TestApp } from '../helpers/test-app.ts';

// T-01 verification: health route, P-08 error model, P-12 logs.
describe('skeleton', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await startTestApp();
  });
  afterAll(async () => {
    await t.close();
  });

  it('health returns 200', async () => {
    const res = await t.app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: 'ok' });
  });

  it('an unexpected error returns a problem with traceId and no stack; the log has the stack and the same traceId', async () => {
    const res = await t.app.inject({ method: 'GET', url: '/api/_test/throw' });
    expect(res.statusCode).toBe(500);
    expect(res.headers['content-type']).toContain('application/problem+json');
    const body = res.json<Record<string, unknown>>();
    expect(body.code).toBe('SERVER_ERROR');
    expect(typeof body.traceId).toBe('string');
    expect(res.body).not.toContain('Forced test failure');
    expect(res.body).not.toMatch(/at .*\.ts/);

    const logs = await t.readLogs();
    const entry = logs.find((l) => l.event === 2000 && l.traceId === body.traceId);
    expect(entry).toBeDefined();
    expect(JSON.stringify(entry)).toContain('Forced test failure');
    expect(JSON.stringify((entry as { err?: { stack?: string } }).err?.stack)).toContain('routes.ts');
  });

  it('an unknown API address returns a 404 problem', async () => {
    const res = await t.app.inject({ method: 'GET', url: '/api/nothing-here' });
    expect(res.statusCode).toBe(404);
    const body = res.json<Record<string, unknown>>();
    expect(body.code).toBe('NOT_FOUND');
    expect(typeof body.traceId).toBe('string');
  });

  it('the cookie header never reaches the logs', async () => {
    await t.app.inject({ method: 'GET', url: '/api/health', headers: { cookie: 'ga_sid=secret-session-value' } });
    const logs = await t.readLogs();
    expect(JSON.stringify(logs)).not.toContain('secret-session-value');
  });
});
