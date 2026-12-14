/**
 * Sign-in throttling (ADR-0007): after 10 failed attempts for the same username + IP within 15 minutes, sign-in is
 * refused with the same generic message (FR-001 AC4). Kept in memory: enough for one process; a restart resets it
 * (stated in the run guide). Old entries are dropped as they expire.
 */
export const MAX_FAILURES = 10;
export const WINDOW_MS = 15 * 60 * 1000;
/** BUG-01: the table cannot grow without limit when many different usernames fail. */
export const MAX_KEYS = 10_000;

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
    const list = [...this.recent(key, now), now];
    if (!this.failures.has(key) && this.failures.size >= MAX_KEYS) this.makeRoom(now);
    this.failures.set(key, list);
  }

  get size(): number {
    return this.failures.size;
  }

  /** Drops the keys whose failures have all expired; if the table is still full, the oldest key goes (a Map keeps insertion order). */
  private makeRoom(now: number): void {
    for (const [key, list] of this.failures) {
      if (list.every((at) => now - at >= WINDOW_MS)) this.failures.delete(key);
    }
    while (this.failures.size >= MAX_KEYS) {
      const oldest = this.failures.keys().next();
      if (oldest.done) break;
      this.failures.delete(oldest.value);
    }
  }

  succeed(key: string): void {
    this.failures.delete(key);
  }
}

export function throttleKey(usernameKey: string, ip: string): string {
  return `${usernameKey}|${ip}`;
}
