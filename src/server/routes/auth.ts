import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { Db } from '../db/database.ts';
import type { Clock } from '../domain/clock.ts';
import { DomainError, ErrorCodes } from '../errors/problems.ts';
import { LogEvents } from '../logging/log-events.ts';
import { hashPassword, verifyPassword } from '../auth/passwords.ts';
import { createSession, deleteSession, findSession, SESSION_COOKIE, type CurrentUser } from '../auth/sessions.ts';
import { SignInThrottle, throttleKey } from '../auth/throttle.ts';
import { rules } from '../../common/rules.ts';
import { lengthOf } from '../../common/user-rules.ts';

/**
 * Sign-in and sign-out (T-04; FR-001, FR-007 AC3, FR-008; ADR-0007). `GET /me` returns the current user for the
 * navigation. The guard (`auth/guard.ts`, T-05) checks the session, idle limit and role before `/me` runs.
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
export function cookieOptions(request: FastifyRequest) {
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(request.hostname);
  return { path: '/', httpOnly: true, sameSite: 'strict' as const, secure: !local };
}

export function toMe(user: CurrentUser) {
  return { id: user.id, username: user.username, fullName: user.fullName, role: user.role };
}

export function authRoutes(api: FastifyInstance, { db, clock, throttle }: AuthDeps): void {
  api.post<{ Body: SignInBody }>('/session', { config: { access: 'public' } }, async (request, reply) => {
    const body = (request.body ?? {}) as SignInBody;
    // BR-17: the username is trimmed; the password never is (DEC-49).
    const username = typeof body.username === 'string' ? body.username.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const missing = [
      ...(username === '' ? [{ field: 'username', code: 'REQUIRED' }] : []),
      ...(password === '' ? [{ field: 'password', code: 'REQUIRED' }] : []),
    ];
    if (missing.length > 0) throw new DomainError(400, ErrorCodes.Validation, missing);

    // BUG-01: no account can have a longer username or password (BR-05, ADR-0007), so a longer one is refused at once:
    // nothing is hashed, remembered or logged whole. The answer is the same generic one.
    if (username.length > rules.username.max || lengthOf(password) > rules.password.max) {
      request.log.info({ event: LogEvents.SignInFailed, ip: request.ip, reason: 'too long' }, 'Sign-in failed');
      throw signInFailed();
    }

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

  api.delete('/session', { config: { access: 'public' } }, async (request, reply: FastifyReply) => {
    const token = request.cookies[SESSION_COOKIE];
    if (token) {
      const session = findSession(db, token);
      deleteSession(db, token);
      if (session) request.log.info({ event: LogEvents.SignedOut, userId: session.user.id }, 'Signed out');
    }
    reply.clearCookie(SESSION_COOKIE, cookieOptions(request));
    return reply.code(204).send();
  });

  api.get('/me', { config: { access: 'user' } }, async (request) => toMe(request.user as CurrentUser));
}
