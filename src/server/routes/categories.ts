import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Db } from '../db/database.ts';
import type { Clock } from '../domain/clock.ts';
import { createCategory, deleteCategory, listCategories, renameCategory } from '../domain/categories.ts';
import { DomainError, ErrorCodes } from '../errors/problems.ts';
import { LogEvents } from '../logging/log-events.ts';

/** Category routes (F-03, SCR-08). Anyone signed in may read (forms, filters); only an Admin may change (BR-01). */
type Params = { id: string };
type Names = { nameAr?: unknown; nameEn?: unknown; version?: unknown };

function idOf(request: FastifyRequest<{ Params: Params }>): number {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw new DomainError(404, ErrorCodes.NotFound);
  return id;
}

export function categoryRoutes(api: FastifyInstance, { db, clock }: { db: Db; clock: Clock }): void {
  const admin = { config: { access: 'admin' as const } };
  const by = (request: FastifyRequest) => (request.user as { id: number }).id;

  api.get('/categories', { config: { access: 'user' } }, async () => listCategories(db));

  api.post<{ Body: Names }>('/categories', admin, async (request, reply) => {
    const category = createCategory(db, clock, request.body ?? {});
    request.log.info({ event: LogEvents.CategoryCreated, categoryId: category.id, by: by(request) }, 'Category created');
    return reply.code(201).send(category);
  });

  api.patch<{ Params: Params; Body: Names }>('/categories/:id', admin, async (request) => {
    const category = renameCategory(db, clock, idOf(request), request.body ?? {});
    request.log.info({ event: LogEvents.CategoryRenamed, categoryId: category.id, by: by(request) }, 'Category renamed');
    return category;
  });

  api.delete<{ Params: Params }>('/categories/:id', admin, async (request, reply) => {
    const id = idOf(request);
    deleteCategory(db, id);
    request.log.info({ event: LogEvents.CategoryDeleted, categoryId: id, by: by(request) }, 'Category deleted');
    return reply.code(204).send();
  });
}
