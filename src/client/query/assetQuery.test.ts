import { describe, expect, it } from 'vitest';
import { activeFilterCount, apiQuery, EMPTY_QUERY, parseQuery, rangeIsBad, serializeQuery, withChange } from './assetQuery.ts';

// T-24 / T-25 / P-10: the URL is the only source of truth.
describe('asset query', () => {
  it('an empty address is the default view and serialises back to nothing', () => {
    expect(parseQuery('')).toEqual(EMPTY_QUERY);
    expect(serializeQuery(EMPTY_QUERY)).toBe('');
  });
  it('round trips every key', () => {
    const state = { q: 'إنارة', cat: '3', st: 'MAINT', from: '2026-01-05', to: '2026-02-01', page: 4 };
    expect(parseQuery(serializeQuery(state))).toEqual(state);
  });
  it('ignores junk: unknown status, non-numeric category, bad dates, bad page', () => {
    expect(parseQuery('?st=NOPE&cat=abc&from=10/06/2026&to=2026-02-30&page=-2')).toEqual(EMPTY_QUERY);
    expect(parseQuery('?page=1.9').page).toBe(1);
  });
  it('spaces-only search is not kept', () => expect(serializeQuery({ ...EMPTY_QUERY, q: '   ' })).toBe(''));
  it('any filter change resets the page to 1', () => {
    expect(withChange({ ...EMPTY_QUERY, page: 5 }, { st: 'OUT' })).toMatchObject({ st: 'OUT', page: 1 });
  });
  it('FR-034 AC6: a range with from after to is detected and not sent to the server', () => {
    const bad = { ...EMPTY_QUERY, from: '2026-06-10', to: '2026-01-01', st: 'GOOD' };
    expect(rangeIsBad(bad)).toBe(true);
    expect(apiQuery(bad, true)).toBe('?st=GOOD');
    expect(rangeIsBad({ ...EMPTY_QUERY, from: '2026-01-01', to: '2026-01-01' })).toBe(false);
  });
  it('the page is sent only when asked (the map has no page)', () => {
    expect(apiQuery({ ...EMPTY_QUERY, page: 3 }, false)).toBe('');
    expect(apiQuery({ ...EMPTY_QUERY, page: 3 }, true)).toBe('?page=3');
  });
  it('counts active filters (date range counts once)', () => {
    expect(activeFilterCount({ ...EMPTY_QUERY, cat: '1', from: '2026-01-01', to: '2026-02-01' })).toBe(2);
  });
});
