import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { Db } from '../db/database.ts';
import type { Clock } from '../domain/clock.ts';
import { DomainError, ErrorCodes } from '../errors/problems.ts';
import { LogEvents } from '../logging/log-events.ts';
import { findSession, SESSION_COOKIE, type CurrentUser } from './sessions.ts';

/**
 * Server guard (T-05, P-01a, ADR-0007, BR-02). Every /api route declares who may call it in `config.access`:
 * - `public`: anyone (health, sign-in, sign-out);
 * - `user`: any signed-in, active user (the AnyUser policy);
 * - `admin`: an active Admin (the Admin policy).
 * A route without a policy stops the app at start-up (fail closed). The role and status are read from the current
 * user row on every request, so a role change or a deactivation applies on the user's next request.
 */
export type Access = 'public' | 'user' | 'admin';

declare module 'fastify' {
  interface FastifyContextConfig {
    access?: Access;
  }
  interface FastifyRequest {
    user?: CurrentUser;
  }
}

export interface RouteEntry {
  method: string;
  url: string;
  access: Access;
}

/** ADR-0007: a session idle for more than 8 hours has ended. */
export const IDLE_LIMIT_MS = 8 * 60 * 60 * 1000;
/** ADR-0007: `LastSeenAt` is written at most once a minute, to limit writes. */
export const TOUCH_EVERY_MS = 60 * 1000;

const sessionEnded = (): DomainError => new DomainError(401, ErrorCodes.SessionEnded);

/** Installs the guard; returns the route registry (filled as routes are registered) used by the permission matrix test. */
export function installGuard(app: FastifyInstance, { db, clock, cookieOptions }: GuardDeps): RouteEntry[] {
  const registry: RouteEntry[] = [];

  app.addHook('onRoute', (route) => {
    if (route.url !== '/api' && !route.url.startsWith('/api/')) return;
    const access = route.config?.access;
    const methods = (Array.isArray(route.method) ? route.method : [route.method]).filter((m) => m !== 'HEAD');
    if (!access) throw new Error(`Route ${methods.join(',')} ${route.url} has no access policy (T-05)`);
    for (const method of methods) registry.push({ method, url: route.url, access });
  });

  app.addHook('onRequest', async (request, reply) => {
    const access = request.routeOptions.config.access;
    if (access === undefined || access === 'public') return;
    request.user = currentUser(request, reply);
    if (access === 'admin' && request.user.role !== 'ADMIN') {
      request.log.warn({ event: LogEvents.AccessDenied, userId: request.user.id, method: request.method, url: request.url }, 'Access denied');
      throw new DomainError(403, ErrorCodes.Forbidden);
    }
  });

  function currentUser(request: FastifyRequest, reply: FastifyReply): CurrentUser {
    const token = request.cookies[SESSION_COOKIE];
    const session = token ? findSession(db, token) : undefined;
    const refuse = (): DomainError => {
      if (token) reply.clearCookie(SESSION_COOKIE, cookieOptions(request));
      return sessionEnded();
    };
    if (!session) throw refuse();

    // FR-006 AC2: a deactivated user's sessions end at their next request.
    if (!session.user.active) {
      db.prepare('DELETE FROM Sessions WHERE UserId = ?').run(session.user.id);
      throw refuse();
    }

    const now = clock.now();
    const idle = now.getTime() - Date.parse(session.lastSeenAt);
    if (idle > IDLE_LIMIT_MS) {
      db.prepare('DELETE FROM Sessions WHERE Id = ?').run(session.sessionId);
      throw refuse();
    }
    if (idle >= TOUCH_EVERY_MS) {
      db.prepare('UPDATE Sessions SET LastSeenAt = ? WHERE Id = ?').run(now.toISOString(), session.sessionId);
    }
    return session.user;
  }

  return registry;
}

export interface GuardDeps {
  db: Db;
  clock: Clock;
  cookieOptions: (request: FastifyRequest) => { path: string; httpOnly: boolean; sameSite: 'strict'; secure: boolean };
}
