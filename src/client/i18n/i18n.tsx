import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import * as assets from './assets.ts';
import * as categories from './categories.ts';
import * as shell from './shell.ts';
import * as signin from './signin.ts';
import * as users from './users.ts';

/**
 * Language (FR-050, BR-18, ADR-0015): own typed dictionaries, no library. Arabic by default; the choice is kept on
 * the device (localStorage). `lang` / `dir` are set on <html>. A missing key in one language is a type error.
 */
export type Lang = 'ar' | 'en';

export const dictionaries = {
  ar: { ...shell.ar, ...signin.ar, ...users.ar, ...categories.ar, ...assets.ar },
  en: { ...shell.en, ...signin.en, ...users.en, ...categories.en, ...assets.en },
} satisfies Record<Lang, Record<string, string>>;

export type TextKey = keyof (typeof dictionaries)['ar'];

export const LANG_KEY = 'ga-lang';

export function readLang(storage: Pick<Storage, 'getItem'>): Lang {
  return storage.getItem(LANG_KEY) === 'en' ? 'en' : 'ar';
}

export function applyLang(lang: Lang, root: HTMLElement = document.documentElement): void {
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

interface I18n {
  lang: Lang;
  t: (key: TextKey) => string;
  setLang: (lang: Lang) => void;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => readLang(localStorage));
  const setLang = useCallback((next: Lang) => {
    localStorage.setItem(LANG_KEY, next);
    applyLang(next);
    setLangState(next);
  }, []);
  const value = useMemo<I18n>(() => ({ lang, setLang, t: (key) => dictionaries[lang][key] }), [lang, setLang]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n outside I18nProvider');
  return value;
}
