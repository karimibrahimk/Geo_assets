import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MAX_KEYS, SignInThrottle, WINDOW_MS } from '../../../src/server/auth/throttle.ts';
import { startTestApp, type TestApp } from '../helpers/test-app.ts';

// BUG-01 (QA, security review): sign-in accepted a username or password of any size, hashed it, and kept every failed
// username in memory for good. Limits of the account rules apply at sign-in too (BR-05, ADR-0007); the memory is bounded.
describe('sign-in input limits (BUG-01)', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await startTestApp();
  });
  afterAll(async () => {
    await t.close();
  });
  const signIn = (username: string, password: string) => t.app.inject({ method: 'POST', url: '/api/session', payload: { username, password } });

  it('a username over 30 characters or a password over 128 is refused with the same generic answer, at once', async () => {
    const normal = await signIn('nobody', 'x'.repeat(20));
    for (const [u, p] of [['u'.repeat(31), 'x'.repeat(20)], ['u'.repeat(100_000), 'x'.repeat(20)], ['nobody', 'p'.repeat(129)], ['nobody', 'p'.repeat(100_000)]] as const) {
      const res = await signIn(u, p);
      expect(res.statusCode).toBe(401);
      expect(res.json().code).toBe(normal.json().code);
    }
  });

  it('a password of exactly 128 characters (counted as characters, not code units) is still tried: only its answer is the generic one', async () => {
    const emoji = '😀'.repeat(128); // 256 UTF-16 units, 128 characters: allowed at creation (ADR-0007)
    const res = await signIn('nobody', emoji);
    expect(res.statusCode).toBe(401);
    expect((await t.readLogs()).some((l) => l.event === 3001 && l.reason === 'unknown')).toBe(true);
  });

  it('a very long username is not written to the log whole', async () => {
    await signIn('z'.repeat(5000), 'x'.repeat(20));
    const text = JSON.stringify(await t.readLogs());
    expect(text).not.toContain('Z'.repeat(200));
    expect(text).not.toContain('z'.repeat(200));
  });

  it('a request body over 256 KiB is refused', async () => {
    const res = await t.app.inject({ method: 'POST', url: '/api/session', payload: { username: 'a', password: 'b'.repeat(300 * 1024) } });
    expect(res.statusCode).toBe(413);
  });
});

describe('sign-in throttle memory (BUG-01)', () => {
  it('never holds more than MAX_KEYS keys, however many different usernames fail', () => {
    const throttle = new SignInThrottle();
    for (let i = 0; i < MAX_KEYS + 500; i++) throttle.fail(`U${i}|1.1.1.1`, 1000 + i);
    expect(throttle.size).toBeLessThanOrEqual(MAX_KEYS);
  });

  it('drops expired entries first, and still blocks a key that is under attack', () => {
    const throttle = new SignInThrottle();
    for (let i = 0; i < 10; i++) throttle.fail('VICTIM|1.1.1.1', 1000 + i);
    expect(throttle.isBlocked('VICTIM|1.1.1.1', 2000)).toBe(true);
    for (let i = 0; i < MAX_KEYS + 10; i++) throttle.fail(`U${i}|2.2.2.2`, 2000 + i);
    expect(throttle.size).toBeLessThanOrEqual(MAX_KEYS);
    // After the window everything has expired and the table empties as it is used.
    throttle.fail('LATE|3.3.3.3', 2000 + WINDOW_MS + 100_000);
    expect(throttle.size).toBe(1);
  });
});
