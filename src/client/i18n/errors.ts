import type { TextKey } from './i18n.tsx';

/**
 * Every problem `code` of the API (P-08) and the text the user sees for it, in both languages (T-33, FR-050).
 * Field-level codes (REQUIRED, TOO_LONG…) are turned into messages next to the field by each form.
 */
export const ERROR_TEXT: Record<string, TextKey> = {
  VALIDATION: 'req',
  NOT_FOUND: 'notAvail',
  SERVER_ERROR: 'serverError',
  UNSUPPORTED_MEDIA: 'serverError',
  SESSION_ENDED: 'sessionEnded',
  FORBIDDEN: 'noAccess',
  DUPLICATE: 'userDup',
  SELF_ACTION: 'selfAction',
  LAST_ADMIN: 'lastAdmin',
  STALE: 'stale',
  CATEGORY_IN_USE: 'catLinked',
  IMAGE_TOO_LARGE: 'imageLarge',
  IMAGE_TYPE: 'imageType',
};
