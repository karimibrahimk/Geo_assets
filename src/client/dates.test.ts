import { describe, expect, it } from 'vitest';
import { formatDate, maskDate, parseDate } from './dates.ts';

// T-27: FR-051 AC1, FR-018 AC2, BR-07, ADR-0015.
describe('dates', () => {
  it('formats ISO as DD/MM/YYYY', () => {
    expect(formatDate('2026-03-09')).toBe('09/03/2026');
    expect(formatDate('2026-12-31')).toBe('31/12/2026');
    expect(formatDate('2028-02-29')).toBe('29/02/2028');
    for (const bad of ['', null, undefined, '2026-13-01', '2026-02-30', '09/03/2026', 'x']) expect(formatDate(bad)).toBe('');
  });
  it('parses DD/MM/YYYY to ISO; real dates only', () => {
    expect(parseDate('09/03/2026')).toBe('2026-03-09');
    expect(parseDate(' 31/12/2026 ')).toBe('2026-12-31');
    for (const bad of ['', '9/3/2026', '31/02/2026', '29/02/2027', '2026-03-09', '09-03-2026', '00/01/2026']) expect(parseDate(bad)).toBeNull();
  });
  it('round trips', () => expect(formatDate(parseDate('05/07/2026') ?? '')).toBe('05/07/2026'));
  it('masks while typing', () => {
    expect(maskDate('0')).toBe('0');
    expect(maskDate('090')).toBe('09/0');
    expect(maskDate('09032026')).toBe('09/03/2026');
    expect(maskDate('09/03/20269999')).toBe('09/03/2026');
    expect(maskDate('ab1c2')).toBe('12');
  });
});
