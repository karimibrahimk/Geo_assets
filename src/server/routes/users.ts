import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Db } from '../db/database.ts';
import type { Clock } from '../domain/clock.ts';
import { createUser, listUsers, resetPassword, setActive, updateUser, type NewUserInput } from '../domain/users.ts';
import { DomainError, ErrorCodes } from '../errors/problems.ts';
import { LogEvents } from '../logging/log-events.ts';

/**
 * User management routes (F-01, SCR-09). Admin only (BR-01); the rules live in `domain/users.ts` (P-01).
 * There is no DELETE route (FR-009): an account is deactivated, never removed.
 */
export interface UserDeps {
  db: Db;
  clock: Clock;
}

type Params = { id: string };

function idOf(request: FastifyRequest<{ Params: Params }>): number {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw new DomainError(404, ErrorCodes.NotFound);
  return id;
}

export function userRoutes(api: FastifyInstance, { db, clock }: UserDeps): void {
  const admin = { config: { access: 'admin' as const } };
  const actor = (request: FastifyRequest): number => (request.user as { id: number }).id;

  api.get('/users', admin, async () => listUsers(db));

  api.post<{ Body: NewUserInput }>('/users', admin, async (request, reply) => {
    const user = await createUser(db, clock, (request.body ?? {}) as NewUserInput);
    request.log.info({ event: LogEvents.UserCreated, userId: user.id, by: actor(request) }, 'User created');
    return reply.code(201).send(user);
  });

  // The body type has no `username`: it cannot be edited (FR-005 AC3).
  api.patch<{ Params: Params; Body: { fullName?: unknown; role?: unknown; version?: unknown } }>('/users/:id', admin, async (request) => {
    const user = updateUser(db, clock, actor(request), idOf(request), request.body ?? {});
    request.log.info({ event: LogEvents.UserUpdated, userId: user.id, by: actor(request), role: user.role }, 'User updated');
    return user;
  });

  api.post<{ Params: Params; Body: { active?: unknown; version?: unknown } }>('/users/:id/active', admin, async (request) => {
    const user = setActive(db, clock, actor(request), idOf(request), request.body ?? {});
    request.log.info({ event: user.active ? LogEvents.UserReactivated : LogEvents.UserDeactivated, userId: user.id, by: actor(request) }, 'User status changed');
    return user;
  });

  api.post<{ Params: Params; Body: { password?: unknown; version?: unknown } }>('/users/:id/password', admin, async (request) => {
    const user = await resetPassword(db, clock, actor(request), idOf(request), request.body ?? {});
    // P-12: who and whom, never the password.
    request.log.info({ event: LogEvents.PasswordReset, userId: user.id, by: actor(request) }, 'Password reset');
    return user;
  });
}
