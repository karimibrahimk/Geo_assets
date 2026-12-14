import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api, isOffline, OfflineError, onForbidden, onUnauthorized } from './api.ts';

// P-09: one client; GET retried once on a network error, changes never; 401 SESSION_ENDED → sign-in.
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  onUnauthorized(undefined);
  onForbidden(undefined);
});

describe('api client', () => {
  it('sends JSON with the same-origin cookie and returns the body', async () => {
    const fetchMock = vi.fn(async () => json(200, { ok: 1 }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await api.post('/api/x', { a: 1 })).toEqual({ ok: 1 });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(init).toMatchObject({ method: 'POST', credentials: 'same-origin', body: '{"a":1}' });
    expect((init.headers as Record<string, string>)['content-type']).toBe('application/json');
  });

  it('a problem becomes an ApiError with code, field errors and traceId', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => json(400, { code: 'VALIDATION', errors: [{ field: 'username', code: 'REQUIRED' }], traceId: 't-1' })));
    const error = await api.post('/api/x', {}).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code: 'VALIDATION', traceId: 't-1', errors: [{ field: 'username', code: 'REQUIRED' }] });
  });

  it('a GET is retried once after a network error', async () => {
    vi.useFakeTimers();
    const fetchMock = vi.fn().mockRejectedValueOnce(new TypeError('network')).mockResolvedValueOnce(json(200, { n: 2 }));
    vi.stubGlobal('fetch', fetchMock);
    const pending = api.get('/api/x');
    await vi.advanceTimersByTimeAsync(1000);
    expect(await pending).toEqual({ n: 2 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('a change request is never retried: offline is reported and the caller keeps its input', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('network'));
    vi.stubGlobal('fetch', fetchMock);
    await expect(api.post('/api/x', {})).rejects.toBeInstanceOf(OfflineError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(isOffline()).toBe(true);
    vi.stubGlobal('fetch', vi.fn(async () => json(200, {})));
    await api.get('/api/x');
    expect(isOffline()).toBe(false);
  });

  it('401 SESSION_ENDED calls the sign-in handler, except for quiet calls', async () => {
    const handler = vi.fn();
    onUnauthorized(handler);
    vi.stubGlobal('fetch', vi.fn(async () => json(401, { code: 'SESSION_ENDED' })));
    await expect(api.get('/api/me', { quiet401: true })).rejects.toMatchObject({ code: 'SESSION_ENDED' });
    expect(handler).not.toHaveBeenCalled();
    await expect(api.get('/api/assets')).rejects.toMatchObject({ code: 'SESSION_ENDED' });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('a wrong sign-in (401 SIGNIN_FAILED) is not a "session ended"', async () => {
    const handler = vi.fn();
    onUnauthorized(handler);
    vi.stubGlobal('fetch', vi.fn(async () => json(401, { code: 'SIGNIN_FAILED' })));
    await expect(api.post('/api/session', {})).rejects.toMatchObject({ code: 'SIGNIN_FAILED' });
    expect(handler).not.toHaveBeenCalled();
  });

  it('403 FORBIDDEN calls the forbidden handler, so the role is read again (UF-02)', async () => {
    const handler = vi.fn();
    onForbidden(handler);
    vi.stubGlobal('fetch', vi.fn(async () => json(403, { code: 'FORBIDDEN' })));
    await expect(api.post('/api/users', {})).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
    expect(handler).toHaveBeenCalledTimes(1);
  });
});
