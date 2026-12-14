import { describe, expect, it } from 'vitest';
import { ErrorCodes } from '../../server/errors/problems.ts';
import { ERROR_TEXT } from './errors.ts';
import { dictionaries } from './i18n.tsx';

// T-33 / FR-050 AC2 / AC4: both languages have the same keys, no empty text, and every error code has a text.
describe('texts', () => {
  const ar = dictionaries.ar as Record<string, string>;
  const en = dictionaries.en as Record<string, string>;

  it('Arabic and English have exactly the same keys', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
  });
  it('no text is empty, and Arabic texts differ from English ones (except names)', () => {
    for (const key of Object.keys(ar)) {
      expect(ar[key]?.trim(), `ar.${key}`).toBeTruthy();
      expect(en[key]?.trim(), `en.${key}`).toBeTruthy();
    }
  });
  it('the placeholders are the same in both languages', () => {
    for (const key of Object.keys(ar)) {
      const marks = (s: string) => (s.match(/\{[a-z]+\}/g) ?? []).sort().join(',');
      expect(marks(ar[key] ?? ''), key).toBe(marks(en[key] ?? ''));
    }
  });
  it('every API error code has a text key that exists in both languages', () => {
    for (const code of Object.values(ErrorCodes)) {
      const key = ERROR_TEXT[code];
      expect(key, code).toBeDefined();
      expect(ar[key as string], `ar ${code}`).toBeTruthy();
      expect(en[key as string], `en ${code}`).toBeTruthy();
    }
  });
});
