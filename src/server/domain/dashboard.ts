import type { Db } from '../db/database.ts';
import { ACTIVE, STATUSES, type Status } from './assets.ts';

/** Dashboard counts (F-05, FR-040…FR-042): active assets only (BR-12); categories with 0 assets still show. */
export interface Dashboard {
  total: number;
  byStatus: Record<Status, number>;
  byCategory: { id: number; nameAr: string; nameEn: string; count: number }[];
}

export function dashboard(db: Db): Dashboard {
  const statusRows = db.prepare(`SELECT a.Status, COUNT(*) AS n FROM Assets a WHERE ${ACTIVE} GROUP BY a.Status`).all() as { Status: Status; n: number }[];
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>;
  for (const r of statusRows) byStatus[r.Status] = r.n;
  const byCategory = (
    db
      .prepare(
        `SELECT c.Id, c.NameAr, c.NameEn, COUNT(a.Id) AS n
           FROM Categories c LEFT JOIN Assets a ON a.CategoryId = c.Id AND ${ACTIVE}
          GROUP BY c.Id ORDER BY n DESC, c.NameEn COLLATE NOCASE`,
      )
      .all() as { Id: number; NameAr: string; NameEn: string; n: number }[]
  ).map((r) => ({ id: r.Id, nameAr: r.NameAr, nameEn: r.NameEn, count: r.n }));
  return { total: byStatus.GOOD + byStatus.MAINT + byStatus.OUT, byStatus, byCategory };
}
