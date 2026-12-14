/**
 * The one API client (tech spec P-09): same-origin cookie, JSON, AbortSignal, 15 s timeout. A GET is retried once
 * after 1 s on a network error; a change request is never retried automatically. Errors come back as `ApiError` with
 * the problem `code` (P-08); a lost connection as `OfflineError`, and the offline state is announced to the screens.
 */
export interface FieldError {
  field: string;
  code: string;
  params?: Record<string, unknown>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly errors: FieldError[];
  readonly traceId: string | undefined;

  constructor(status: number, code: string, errors: FieldError[] = [], traceId?: string) {
    super(code);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.errors = errors;
    this.traceId = traceId;
  }
}

/** The trace id of the last failed request, shown next to a server error so it can be found in the log (P-08, T-28). */
let lastTraceId: string | undefined;
export const getLastTraceId = (): string | undefined => lastTraceId;

export class OfflineError extends Error {
  constructor() {
    super('OFFLINE');
    this.name = 'OfflineError';
  }
}

type Listener = (value: boolean) => void;
const offlineListeners = new Set<Listener>();
let offline = typeof navigator !== 'undefined' ? !navigator.onLine : false;

function setOffline(value: boolean): void {
  if (value === offline) return;
  offline = value;
  offlineListeners.forEach((listener) => listener(value));
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => setOffline(false));
  window.addEventListener('offline', () => setOffline(true));
}

export function isOffline(): boolean {
  return offline;
}

export function onOfflineChange(listener: Listener): () => void {
  offlineListeners.add(listener);
  return () => offlineListeners.delete(listener);
}

/** Called on any 401 except the sign-in call itself: the app goes to sign-in with "session ended" (P-09). */
let forbiddenHandler: (() => void) | undefined;
/** UF-02: a 403 means the user's role may have changed; the session reloads it so the screen shows the new permissions. */
export function onForbidden(handler: (() => void) | undefined): void {
  forbiddenHandler = handler;
}

let unauthorizedHandler: (() => void) | undefined;
export function onUnauthorized(handler: (() => void) | undefined): void {
  unauthorizedHandler = handler;
}

const TIMEOUT_MS = 15_000;
const RETRY_DELAY_MS = 1_000;

export interface RequestOptions {
  signal?: AbortSignal;
  /** Do not report a 401 as "session ended" (sign-in, and the first check of who is signed in). */
  quiet401?: boolean;
}

async function send(method: string, path: string, body: unknown, options: RequestOptions): Promise<Response> {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;
  return fetch(path, {
    method,
    credentials: 'same-origin',
    // A FormData body (the asset image, FR-015) sets its own multipart header; the browser adds the Origin header.
    headers: body === undefined || body instanceof FormData ? { accept: 'application/json' } : { accept: 'application/json', 'content-type': 'application/json' },
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    signal,
  });
}

export async function request<T>(method: string, path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
  let response: Response;
  try {
    response = await send(method, path, body, options);
  } catch (error) {
    if (options.signal?.aborted) throw error;
    if (method !== 'GET') {
      setOffline(true);
      throw new OfflineError();
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    try {
      response = await send(method, path, body, options);
    } catch {
      setOffline(true);
      throw new OfflineError();
    }
  }
  setOffline(false);

  if (response.ok) {
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }

  let problem: { code?: string; errors?: FieldError[]; traceId?: string } = {};
  try {
    problem = (await response.json()) as typeof problem;
  } catch {
    // Not a problem body (proxy error page…): keep the status only.
  }
  const error = new ApiError(response.status, problem.code ?? 'SERVER_ERROR', problem.errors ?? [], problem.traceId);
  lastTraceId = problem.traceId;
  if (response.status === 401 && !options.quiet401 && error.code === 'SESSION_ENDED') unauthorizedHandler?.();
  if (response.status === 403 && error.code === 'FORBIDDEN') forbiddenHandler?.();
  throw error;
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) => request<T>('GET', path, undefined, options),
  post: <T>(path: string, body: unknown, options?: RequestOptions) => request<T>('POST', path, body, options),
  patch: <T>(path: string, body: unknown, options?: RequestOptions) => request<T>('PATCH', path, body, options),
  delete: <T>(path: string, options?: RequestOptions) => request<T>('DELETE', path, undefined, options),
};
