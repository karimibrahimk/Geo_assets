import { formatAssetNumber } from '../domain/asset-number.ts';
import type { Db } from './database.ts';

/**
 * Asset numbers (ADR-0008, P-06): the `asset` counter row is incremented in the same transaction as the insert.
 * The write lock of that transaction serialises two creates, so they get different numbers; the UNIQUE index on
 * Number is the last guard. A rolled-back transaction gives its number back: no committed number is ever reused.
 * Must be called inside `inTransaction`.
 */
export function nextAssetNumber(db: Db): string {
  return reserveAssetNumbers(db, 1)[0] as string;
}

/** Reserves `count` consecutive numbers in one statement (seed). Must be called inside `inTransaction`. */
export function reserveAssetNumbers(db: Db, count: number): string[] {
  if (!db.isTransaction) {
    throw new Error('Asset numbers must be taken inside the insert transaction');
  }
  const row = db.prepare("UPDATE Counters SET Value = Value + ? WHERE Name = 'asset' RETURNING Value").get(count) as
    | { Value: number }
    | undefined;
  if (!row) throw new Error('Counters row "asset" is missing: run migrate');
  const first = row.Value - count + 1;
  return Array.from({ length: count }, (_, i) => formatAssetNumber(first + i));
}
