/**
 * Error model of tech spec P-08: every error is an RFC 9457 problem with `code` (the UI turns it into AR/EN text)
 * and `traceId` (the same id is in the log). Never a stack trace or exception text.
 */
export const ErrorCodes = {
  Validation: 'VALIDATION',
  NotFound: 'NOT_FOUND',
  ServerError: 'SERVER_ERROR',
  UnsupportedMedia: 'UNSUPPORTED_MEDIA',
  SessionEnded: 'SESSION_ENDED',
  Forbidden: 'FORBIDDEN',
  Duplicate: 'DUPLICATE',
  /** BR-03: an Admin cannot change their own role, deactivate or reset their own account (409). */
  SelfAction: 'SELF_ACTION',
  /** BR-03: the action would leave no active Admin (409). */
  LastAdmin: 'LAST_ADMIN',
  /** P-04: the record changed since it was read (409). */
  Stale: 'STALE',
  /** BR-15: the category is linked to at least one asset, active or archived (409). */
  CategoryInUse: 'CATEGORY_IN_USE',
  /** BR-10: the image is over 5 MB (413). */
  ImageTooLarge: 'IMAGE_TOO_LARGE',
  /** BR-10: not a JPG or PNG, or a file that cannot be decoded (415). */
  ImageType: 'IMAGE_TYPE',
} as const;

export interface FieldError {
  field: string;
  code: string;
  params?: Record<string, unknown>;
}

/** A known business or validation failure: becomes a problem with its own status and code. */
export class DomainError extends Error {
  readonly status: number;
  readonly code: string;
  readonly errors: FieldError[];

  constructor(status: number, code: string, errors: FieldError[] = []) {
    super(code);
    this.name = 'DomainError';
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

export interface Problem {
  type: 'about:blank';
  title: string;
  status: number;
  code: string;
  traceId: string;
  errors?: FieldError[];
}

export function problem(status: number, code: string, traceId: string, errors?: FieldError[]): Problem {
  return { type: 'about:blank', title: code, status, code, traceId, ...(errors && errors.length > 0 ? { errors } : {}) };
}

/** The code for a framework error that has only an HTTP status (bad JSON, too large, unknown route…). */
export function codeForStatus(status: number): string {
  if (status === 404) return ErrorCodes.NotFound;
  if (status === 401) return ErrorCodes.SessionEnded;
  if (status === 403) return ErrorCodes.Forbidden;
  if (status === 415) return ErrorCodes.UnsupportedMedia;
  if (status >= 400 && status < 500) return ErrorCodes.Validation;
  return ErrorCodes.ServerError;
}
