import { describe, expect, it } from 'vitest';
import { dictionaries, readLang } from '../i18n/i18n.tsx';
import { initials } from '../session.tsx';
import { navFor } from './nav.ts';
import { readTheme } from './theme.tsx';

const storage = (values: Record<string, string>) => ({ getItem: (key: string) => values[key] ?? null });

describe('navigation by role (FR-002, FR-003 AC2)', () => {
  it('Admin sees every entry', () => {
    expect(navFor('ADMIN').map((n) => n.key)).toEqual(['assets', 'dashboard', 'categories', 'users']);
  });
  it('Viewer has no Categories or Users', () => {
    expect(navFor('VIEWER').map((n) => n.key)).toEqual(['assets', 'dashboard']);
  });
  it('no user yet: no Admin entries', () => {
    expect(navFor(undefined).map((n) => n.key)).toEqual(['assets', 'dashboard']);
  });
});

describe('language (FR-050, BR-18)', () => {
  it('Arabic on the first visit, the saved choice afterwards', () => {
    expect(readLang(storage({}))).toBe('ar');
    expect(readLang(storage({ 'ga-lang': 'en' }))).toBe('en');
    expect(readLang(storage({ 'ga-lang': 'fr' }))).toBe('ar');
  });
  it('both dictionaries have the same keys and no empty text', () => {
    expect(Object.keys(dictionaries.en).sort()).toEqual(Object.keys(dictionaries.ar).sort());
    for (const lang of ['ar', 'en'] as const) {
      for (const text of Object.values(dictionaries[lang])) expect(text.trim()).not.toBe('');
    }
  });
});

describe('appearance (DD-07)', () => {
  it('device setting first, then the saved choice', () => {
    expect(readTheme(storage({}), true)).toBe('dark');
    expect(readTheme(storage({}), false)).toBe('light');
    expect(readTheme(storage({ 'ga-theme': 'light' }), true)).toBe('light');
  });
});

describe('avatar initials', () => {
  it('first letters of two words, without "ال"', () => {
    expect(initials('مسؤول تجريبي')).toBe('مت');
    expect(initials('أحمد العتيبي')).toBe('أع');
    expect(initials('Karim Ibrahim')).toBe('KI');
  });
});
