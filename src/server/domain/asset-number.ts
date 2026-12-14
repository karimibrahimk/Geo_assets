/** Asset number of ADR-0008: `A-` + at least 6 digits (A-000001 … A-999999, then A-1000000). */
export function formatAssetNumber(value: number): string {
  if (!Number.isInteger(value) || value < 1) {
    throw new RangeError(`Asset number value must be a positive integer: ${value}`);
  }
  return `A-${String(value).padStart(6, '0')}`;
}
