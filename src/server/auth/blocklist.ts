import common from '../data/common-passwords.json' with { type: 'json' };

/**
 * Common-password blocklist (ADR-0007). Source and licence: `data/common-passwords.LICENSE.md`. The match ignores
 * letter case, so `Password1234567` is refused as well as `password1234567`.
 */
const blocked = new Set<string>(common as string[]);

export const isCommonPassword = (password: string): boolean => blocked.has(password.toLowerCase());
