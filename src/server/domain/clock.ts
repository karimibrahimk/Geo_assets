/** The time source (P-11, ADR-0015). Injected so tests can set 23:59 and 00:01 Riyadh time. */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = { now: () => new Date() };

/** A clock that always returns the same instant (tests). */
export function fixedClock(iso: string): Clock {
  const at = new Date(iso);
  return { now: () => new Date(at) };
}

const riyadhDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Riyadh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The calendar date in Asia/Riyadh (UTC+3, no daylight saving) as `YYYY-MM-DD` (FR-018, P-11). */
export function riyadhDate(at: Date): string {
  return riyadhDay.format(at);
}

/** `YYYY-MM-DD` plus a number of days (negative = earlier). Pure date arithmetic, no time zone. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
