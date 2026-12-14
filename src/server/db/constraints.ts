/**
 * SQLite extended result codes for constraint failures (ADR-0019 mapping of P-03). Repositories turn these into
 * clear errors (409 DUPLICATE, CATEGORY_IN_USE …); a race that slips past the API checks ends here.
 */
export const SqliteCodes = {
  Unique: 2067,
  PrimaryKey: 1555,
  ForeignKey: 787,
  Check: 275,
  NotNull: 1299,
} as const;

export function sqliteCode(error: unknown): number | undefined {
  if (typeof error === 'object' && error !== null && 'errcode' in error && typeof error.errcode === 'number') {
    return error.errcode;
  }
  return undefined;
}

export const isUniqueViolation = (error: unknown): boolean => sqliteCode(error) === SqliteCodes.Unique;
export const isForeignKeyViolation = (error: unknown): boolean => sqliteCode(error) === SqliteCodes.ForeignKey;
export const isCheckViolation = (error: unknown): boolean => sqliteCode(error) === SqliteCodes.Check;
