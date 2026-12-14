import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { Db } from '../db/database.ts';
import type { Clock } from '../domain/clock.ts';
import { DomainError, ErrorCodes } from '../errors/problems.ts';
import { LogEvents } from '../logging/log-events.ts';
import { hashPassword, verifyPassword } from '../auth/passwords.ts';
import { createSession, deleteSession, findSession, SESSION_COOKIE, type CurrentUser } from '../auth/sessions.ts';
import { SignInThrottle, throttleKey } from '../auth/throttle.ts';

/**
 * Sign-in and sign-out (T-04; FR-001, FR-007 AC3, FR-008; ADR-0007). `GET /me` returns the current user for the
 * navigation. The full guard on every route (idle limit, policies, permission matrix) is T-05.
 */
export interface AuthDeps {
  db: Db;
  clock: Clock;
  throttle: SignInThrottle;
}

interface SignInBody {
  username?: unknown;
  password?: unknown;
}

const signInFailed = (): DomainError => new DomainError(401, 'SIGNIN_FAILED');

/** Compared against when the username does not exist, so the answer takes the same time either way. */
const dummyHash = hashPassword('not a real password, timing only');

/** `Secure` everywhere except plain-http localhost (tech spec §5). */
function cookieOptions(request: FastifyRequest) {
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(request.hostname);
  return { path: '/', httpOnly: true, sameSite: 'strict' as const, secure: !local };
}

export function toMe(user: CurrentUser) {
  return { id: user.id, username: user.username, fullName: user.fullName, role: user.role };
}

export function authRoutes(api: FastifyInstance, { db, clock, throttle }: AuthDeps): void {
  api.post<{ Body: SignInBody }>('/session', async (request, reply) => {
    const body = (request.body ?? {}) as SignInBody;
    // BR-17: the username is trimmed; the password never is (DEC-49).
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const missing = [
      ...(username === '' ? [{ field: 'username', code: 'REQUIRED' }] : []),
      ...(password === '' ? [{ field: 'password', code: 'REQUIRED' }] : []),
    ];
    if (missing.length > 0) throw new DomainError(400, ErrorCodes.Validation, missing);

    const usernameKey = username.toUpperCase();
    const key = throttleKey(usernameKey, request.ip);
    const now = clock.now().getTime();
    if (throttle.isBlocked(key, now)) {
      request.log.warn({ event: LogEvents.SignInThrottled, username: usernameKey, ip: request.ip }, 'Sign-in throttled');
      throw signInFailed();
    }

    const user = db
      .prepare('SELECT Id, Username, FullName, Role, Active, Version, PasswordHash FROM Users WHERE UsernameKey = ?')
      .get(usernameKey) as
      | { Id: number; Username: string; FullName: string; Role: 'ADMIN' | 'VIEWER'; Active: number; Version: number; PasswordHash: string }
      | undefined;
    const passwordOk = await verifyPassword(password, user?.PasswordHash ?? (await dummyHash));
    if (!user || !passwordOk || user.Active !== 1) {
      throttle.fail(key, now);
      request.log.info(
        { event: LogEvents.SignInFailed, username: usernameKey, ip: request.ip, reason: !user ? 'unknown' : !passwordOk ? 'password' : 'inactive' },
        'Sign-in failed',
      );
      throw signInFailed();
    }

    throttle.succeed(key);
    const token = createSession(db, user.Id, clock);
    request.log.info({ event: LogEvents.SignInSucceeded, userId: user.Id }, 'Signed in');
    reply.setCookie(SESSION_COOKIE, token, cookieOptions(request));
    return toMe({ id: user.Id, username: user.Username, fullName: user.FullName, role: user.Role, active: true, version: user.Version });
  });

  api.delete('/session', async (request, reply: FastifyReply) => {
    const token = request.cookies[SESSION_COOKIE];
    if (token) {
      const session = findSession(db, token);
      deleteSession(db, token);
      if (session) request.log.info({ event: LogEvents.SignedOut, userId: session.user.id }, 'Signed out');
    }
    reply.clearCookie(SESSION_COOKIE, cookieOptions(request));
    return reply.code(204).send();
  });

  api.get('/me', async (request) => {
    const token = request.cookies[SESSION_COOKIE];
    const session = token ? findSession(db, token) : undefined;
    if (!session || !session.user.active) throw new DomainError(401, 'SESSION_ENDED');
    return toMe(session.user);
  });
}
