import { parseDate } from '../dates.ts';

/**
 * Search and filter state of the map and the list (P-10, ADR-0012). The URL is the only source of truth:
 * `q`, `cat`, `st`, `from`, `to` (ISO), `page`. Pure functions; the hook that calls the API is in `useAssetQuery.ts`.
 */
export interface AssetQueryState {
  q: string;
  cat: string;
  st: string;
  from: string;
  to: string;
  page: number;
}

export const EMPTY_QUERY: AssetQueryState = { q: '', cat: '', st: '', from: '', to: '', page: 1 };
export const STATUS_VALUES = ['GOOD', 'MAINT', 'OUT'] as const;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function parseQuery(search: string): AssetQueryState {
  const p = new URLSearchParams(search);
  const date = (key: string): string => {
    const v = p.get(key) ?? '';
    return ISO.test(v) && parseDate(`${v.slice(8, 10)}/${v.slice(5, 7)}/${v.slice(0, 4)}`) ? v : '';
  };
  const st = p.get('st') ?? '';
  const page = Math.floor(Number(p.get('page') ?? 1));
  const cat = p.get('cat') ?? '';
  return {
    q: p.get('q') ?? '',
    cat: /^\d+$/.test(cat) ? cat : '',
    st: (STATUS_VALUES as readonly string[]).includes(st) ? st : '',
    from: date('from'),
    to: date('to'),
    page: Number.isFinite(page) && page >= 1 ? page : 1,
  };
}

/** Empty values are left out, so the address stays short and the default view has no query string. */
export function serializeQuery(state: AssetQueryState): string {
  const p = new URLSearchParams();
  if (state.q.trim() !== '') p.set('q', state.q);
  if (state.cat) p.set('cat', state.cat);
  if (state.st) p.set('st', state.st);
  if (state.from) p.set('from', state.from);
  if (state.to) p.set('to', state.to);
  if (state.page > 1) p.set('page', String(state.page));
  const text = p.toString();
  return text ? `?${text}` : '';
}

/** FR-034 AC6: a range with "from" after "to" is not applied. */
export const rangeIsBad = (s: Pick<AssetQueryState, 'from' | 'to'>): boolean => s.from !== '' && s.to !== '' && s.from > s.to;

/** What is sent to the server: the same state without page when `withPage` is false, and with a bad range dropped (P-10). */
export function apiQuery(state: AssetQueryState, withPage: boolean): string {
  const bad = rangeIsBad(state);
  return serializeQuery({ ...state, from: bad ? '' : state.from, to: bad ? '' : state.to, page: withPage ? state.page : 1 });
}

/** Any change to a filter resets the page to 1 (P-10). */
export function withChange(state: AssetQueryState, change: Partial<Omit<AssetQueryState, 'page'>>): AssetQueryState {
  return { ...state, ...change, page: 1 };
}

export const activeFilterCount = (s: AssetQueryState): number => [s.cat, s.st, s.from || s.to].filter(Boolean).length;
