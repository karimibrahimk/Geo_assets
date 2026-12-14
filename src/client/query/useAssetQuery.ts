import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { api } from '../api.ts';
import { apiQuery, parseQuery, serializeQuery, withChange, type AssetQueryState } from './assetQuery.ts';

/** One response feeds the list rows, the map points and the tiles (P-10), so they always agree. */
export type Status = 'GOOD' | 'MAINT' | 'OUT';

export interface AssetRowDto {
  id: number;
  number: string;
  name: string;
  categoryId: number;
  categoryNameAr: string;
  categoryNameEn: string;
  status: Status;
  registeredOn: string;
}

export interface AssetListDto {
  rows: AssetRowDto[];
  total: number;
  points: [number, number, number, Status][];
  byStatus: Record<Status, number>;
  page: number;
  pageSize: number;
}

export interface AssetQuery {
  state: AssetQueryState;
  data: AssetListDto | null;
  loading: boolean;
  failed: boolean;
  /** Applies a filter change: resets the page and keeps the address as the only state (P-10). `replace` for typing. */
  change: (change: Partial<Omit<AssetQueryState, 'page'>>, replace?: boolean) => void;
  setPage: (page: number) => void;
  reload: () => void;
  /** The query string to keep when moving between map and list (T-25). */
  search: string;
}

export function useAssetQuery(withPage: boolean): AssetQuery {
  const location = useLocation();
  const navigate = useNavigate();
  const state = useMemo(() => parseQuery(location.search), [location.search]);
  const [data, setData] = useState<AssetListDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloads, setReloads] = useState(0);
  const latest = useRef(0);

  // The server query ignores the page on the map and a bad date range; the key lets the effect run only when that changes.
  const key = apiQuery(state, withPage);
  useEffect(() => {
    const controller = new AbortController();
    const ticket = ++latest.current;
    api
      .get<AssetListDto>(`/api/assets${key}`, { signal: controller.signal })
      .then((result) => {
        if (ticket !== latest.current) return; // a newer request has started: the latest wins (P-10)
        setData(result);
        setFailed(false);
        setLoading(false);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || ticket !== latest.current) return;
        void error;
        setFailed(true);
        setLoading(false);
      });
    return () => controller.abort();
  }, [key, reloads]);

  const change = useCallback(
    (patch: Partial<Omit<AssetQueryState, 'page'>>, replace = false) => navigate({ pathname: location.pathname, search: serializeQuery(withChange(state, patch)) }, { replace }),
    [navigate, location.pathname, state],
  );
  const setPage = useCallback((page: number) => navigate({ pathname: location.pathname, search: serializeQuery({ ...state, page }) }), [navigate, location.pathname, state]);
  const reload = useCallback(() => {
    setLoading(true);
    setReloads((n) => n + 1);
  }, []);

  return { state, data, loading, failed, change, setPage, reload, search: location.search };
}
