import type { FastifyInstance } from 'fastify';
import type { Db } from '../db/database.ts';
import type { Clock } from '../domain/clock.ts';
import { LogEvents } from '../logging/log-events.ts';
import { createUser, listUsers, type NewUserInput } from '../domain/users.ts';

/** User management routes (F-01, SCR-09). Admin only (BR-01); the rules live in `domain/users.ts` (P-01). */
export interface UserDeps {
  db: Db;
  clock: Clock;
}

export function userRoutes(api: FastifyInstance, { db, clock }: UserDeps): void {
  api.get('/users', { config: { access: 'admin' } }, async () => listUsers(db));

  api.post<{ Body: NewUserInput }>('/users', { config: { access: 'admin' } }, async (request, reply) => {
    const user = await createUser(db, clock, (request.body ?? {}) as NewUserInput);
    request.log.info({ event: LogEvents.UserCreated, userId: user.id, by: request.user?.id }, 'User created');
    return reply.code(201).send(user);
  });
}
