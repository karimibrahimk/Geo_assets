/**
 * Dates (BR-07, FR-051, ADR-0015, P-11): the API speaks ISO `YYYY-MM-DD`; every date the user sees or types is
 * DD/MM/YYYY (Gregorian). One formatter and one parser, so no screen formats a date by itself.
 */
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const DMY = /^(\d{2})\/(\d{2})\/(\d{4})$/;

function valid(y: number, m: number, d: number): boolean {
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** `2026-03-09` → `09/03/2026`. An empty or invalid value gives an empty string. */
export function formatDate(iso: string | null | undefined): string {
  const match = iso ? ISO.exec(iso) : null;
  if (!match || !valid(Number(match[1]), Number(match[2]), Number(match[3]))) return '';
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/** `09/03/2026` → `2026-03-09`; `null` when it is not a real calendar date. */
export function parseDate(text: string): string | null {
  const match = DMY.exec(text.trim());
  if (!match || !valid(Number(match[3]), Number(match[2]), Number(match[1]))) return null;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

/** Keeps digits only and adds the slashes while typing: `09032026` → `09/03/2026`. */
export function maskDate(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}
