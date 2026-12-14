/**
 * Sign-in throttling (ADR-0007): after 10 failed attempts for the same username + IP within 15 minutes, sign-in is
 * refused with the same generic message (FR-001 AC4). Kept in memory: enough for one process; a restart resets it
 * (stated in the run guide). Old entries are dropped as they expire.
 */
export const MAX_FAILURES = 10;
export const WINDOW_MS = 15 * 60 * 1000;

export class SignInThrottle {
  private readonly failures = new Map<string, number[]>();

  private recent(key: string, now: number): number[] {
    const list = (this.failures.get(key) ?? []).filter((at) => now - at < WINDOW_MS);
    if (list.length === 0) this.failures.delete(key);
    else this.failures.set(key, list);
    return list;
  }

  isBlocked(key: string, now: number): boolean {
    return this.recent(key, now).length >= MAX_FAILURES;
  }

  fail(key: string, now: number): void {
    this.failures.set(key, [...this.recent(key, now), now]);
  }

  succeed(key: string): void {
    this.failures.delete(key);
  }
}

export function throttleKey(usernameKey: string, ip: string): string {
  return `${usernameKey}|${ip}`;
}
