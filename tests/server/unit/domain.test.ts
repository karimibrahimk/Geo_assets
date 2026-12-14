import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { assetSearchKey, fold } from '../../../src/common/fold.ts';
import { generatePassword, hashPassword, PASSWORD_ITERATIONS, verifyPassword } from '../../../src/server/auth/passwords.ts';
import { formatAssetNumber } from '../../../src/server/domain/asset-number.ts';
import { addDays, fixedClock, riyadhDate } from '../../../src/server/domain/clock.ts';
import { loadKsaBorder } from '../../../src/server/domain/ksa-border.ts';

const shared = (file: string): unknown => JSON.parse(readFileSync(new URL(`../../../shared/${file}`, import.meta.url), 'utf8'));

describe('search fold (ADR-0012, BR-16, P-14 vectors)', () => {
  const { cases } = shared('fold-cases.json') as { cases: { input: string; output: string }[] };
  it.each(cases)('$input', ({ input, output }) => {
    expect(fold(input)).toBe(output);
  });

  it('asset search key folds number and name together', () => {
    expect(assetSearchKey('A-000123', 'عمود إنارة')).toBe('a-000123 عمود اناره');
  });
});

describe('KSA border (ADR-0006, P-14 vectors)', () => {
  const border = loadKsaBorder('data/ksa-adm0.geojson');
  const { points } = shared('ksa-points.json') as { points: { name: string; lat: number; lng: number; inside: boolean }[] };
  it.each(points)('$name → inside: $inside', ({ lat, lng, inside }) => {
    expect(border.contains(lat, lng)).toBe(inside);
  });
});

describe('asset number format (ADR-0008)', () => {
  it.each([
    [1, 'A-000001'],
    [123, 'A-000123'],
    [999999, 'A-999999'],
    [1000000, 'A-1000000'],
  ])('%i → %s', (value, expected) => {
    expect(formatAssetNumber(value)).toBe(expected);
  });

  it('refuses zero and fractions', () => {
    expect(() => formatAssetNumber(0)).toThrow(RangeError);
    expect(() => formatAssetNumber(1.5)).toThrow(RangeError);
  });
});

describe('Riyadh date (P-11, FR-018)', () => {
  it('23:59 Riyadh is still that day', () => {
    expect(riyadhDate(fixedClock('2026-12-14T20:59:00Z').now())).toBe('2026-12-14');
  });
  it('00:01 Riyadh is already the next day (while UTC is still the day before)', () => {
    expect(riyadhDate(fixedClock('2026-12-14T21:01:00Z').now())).toBe('2026-12-15');
  });
  it('date arithmetic crosses months and years', () => {
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29');
  });
});

describe('passwords (ADR-0007)', () => {
  it('hash format is pbkdf2-sha512 with 220,000 iterations and a random salt', async () => {
    const a = await hashPassword('correct horse battery staple');
    const b = await hashPassword('correct horse battery staple');
    expect(a).toMatch(new RegExp(`^pbkdf2-sha512\\$${PASSWORD_ITERATIONS}\\$[A-Za-z0-9+/=]{24}\\$[A-Za-z0-9+/=]{44}$`));
    expect(PASSWORD_ITERATIONS).toBe(220_000);
    expect(a).not.toBe(b);
  });

  it('verifies the right password only', async () => {
    const hash = await hashPassword('correct horse battery staple');
    expect(await verifyPassword('correct horse battery staple', hash)).toBe(true);
    expect(await verifyPassword('correct horse battery stapl', hash)).toBe(false);
    expect(await verifyPassword('anything', 'not-a-hash')).toBe(false);
  });

  it('generated passwords have 20 characters and differ', () => {
    const a = generatePassword();
    expect(a).toHaveLength(20);
    expect(generatePassword()).not.toBe(a);
  });
});
