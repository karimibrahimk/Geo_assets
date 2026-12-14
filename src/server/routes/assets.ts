import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { Db } from '../db/database.ts';
import type { Clock } from '../domain/clock.ts';
import { archiveAsset, createAsset, getAsset, listAssets, nearbyCheck, updateAsset, type AssetInput, type AssetQuery } from '../domain/assets.ts';
import type { KsaBorder } from '../domain/ksa-border.ts';
import { DomainError, ErrorCodes } from '../errors/problems.ts';
import { LogEvents } from '../logging/log-events.ts';

/**
 * Asset routes (F-02, F-04). Read: any signed-in user. Change: Admin (BR-01). The request types do not contain `number`,
 * `registeredOn` or `archived`, so a client cannot set them (tech spec §4). Image upload joins in T-21.
 */
type Params = { id: string };

function idOf(request: FastifyRequest<{ Params: Params }>): number {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) throw new DomainError(404, ErrorCodes.NotFound);
  return id;
}

export function assetRoutes(api: FastifyInstance, { db, clock, border }: { db: Db; clock: Clock; border: KsaBorder }): void {
  const admin = { config: { access: 'admin' as const } };
  const user = { config: { access: 'user' as const } };
  const by = (request: FastifyRequest) => (request.user as { id: number }).id;

  api.get<{ Querystring: AssetQuery }>('/assets', user, async (request) => listAssets(db, request.query));
  api.get<{ Params: Params }>('/assets/:id', user, async (request) => getAsset(db, idOf(request)));

  api.post<{ Body: AssetInput }>('/assets', admin, async (request, reply) => {
    const { asset, created } = createAsset(db, clock, border, request.body ?? {});
    if (created) request.log.info({ event: LogEvents.AssetCreated, assetId: asset.id, number: asset.number, by: by(request) }, 'Asset created');
    return reply.code(created ? 201 : 200).send(asset);
  });

  api.patch<{ Params: Params; Body: AssetInput }>('/assets/:id', admin, async (request) => {
    const asset = updateAsset(db, clock, border, idOf(request), request.body ?? {});
    request.log.info({ event: LogEvents.AssetUpdated, assetId: asset.id, by: by(request) }, 'Asset updated');
    return asset;
  });

  api.post<{ Params: Params; Body: { version?: unknown } }>('/assets/:id/archive', admin, async (request, reply) => {
    const id = idOf(request);
    archiveAsset(db, clock, id, request.body ?? {});
    request.log.info({ event: LogEvents.AssetArchived, assetId: id, by: by(request) }, 'Asset archived');
    return reply.code(204).send();
  });

  api.post<{ Body: { lat?: unknown; lng?: unknown; categoryId?: unknown; excludeId?: unknown } }>('/assets/nearby-check', admin, async (request) => ({
    matches: nearbyCheck(db, border, request.body ?? {}),
  }));
}
