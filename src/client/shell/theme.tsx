import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

/**
 * Light / dark appearance (design-system, DD-07): the device setting decides on the first visit; the user's choice is
 * kept on the device. Applied as `data-theme` on <html>; every colour comes from the tokens in styles/app.css.
 */
export type Theme = 'light' | 'dark';

export const THEME_KEY = 'ga-theme';

export function readTheme(storage: Pick<Storage, 'getItem'>, prefersDark: boolean): Theme {
  const saved = storage.getItem(THEME_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return prefersDark ? 'dark' : 'light';
}

export function applyTheme(theme: Theme, root: HTMLElement = document.documentElement): void {
  root.dataset.theme = theme;
}

const ThemeContext = createContext<{ theme: Theme; toggle: () => void } | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() =>
    readTheme(localStorage, window.matchMedia('(prefers-color-scheme: dark)').matches),
  );
  const toggle = useCallback(() => {
    setTheme((current) => {
      const next: Theme = current === 'dark' ? 'light' : 'dark';
      localStorage.setItem(THEME_KEY, next);
      applyTheme(next);
      return next;
    });
  }, []);
  const value = useMemo(() => ({ theme, toggle }), [theme, toggle]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): { theme: Theme; toggle: () => void } {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme outside ThemeProvider');
  return value;
}
