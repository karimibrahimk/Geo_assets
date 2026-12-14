import { useEffect, useState } from 'react';
import { api } from '../../api.ts';
import type { CategoryRow } from '../Categories.tsx';

/** The category list for filters and the asset form (read by any signed-in user). */
export function useCategories(): CategoryRow[] {
  const [rows, setRows] = useState<CategoryRow[]>([]);
  useEffect(() => {
    let live = true;
    api
      .get<CategoryRow[]>('/api/categories')
      .then((list) => live && setRows(list))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  return rows;
}
