/**
 * Search folding of ADR-0012 / BR-16, used only for matching; stored and shown values never change.
 * Lower-case; أ إ آ → ا; ة → ه; ى → ي; Arabic diacritics (U+064B…U+065F, U+0670) and tatweel (U+0640) removed.
 * One implementation for the server (the one that counts) and the client (highlight), checked by shared/fold-cases.json.
 */
export function fold(text: string): string {
  let out = '';
  for (const ch of text.toLowerCase()) {
    const code = ch.codePointAt(0) ?? 0;
    if (ch === 'أ' || ch === 'إ' || ch === 'آ') out += 'ا';
    else if (ch === 'ة') out += 'ه';
    else if (ch === 'ى') out += 'ي';
    else if (code === 0x0640 || (code >= 0x064b && code <= 0x065f) || code === 0x0670) continue;
    else out += ch;
  }
  return out;
}

/** The stored `SearchKey` of an asset: fold(number + " " + name). */
export function assetSearchKey(number: string, name: string): string {
  return fold(`${number} ${name}`);
}
