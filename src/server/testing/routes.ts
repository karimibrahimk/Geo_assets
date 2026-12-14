import type { FastifyInstance } from 'fastify';
import type { Db } from '../db/database.ts';
import type { Clock } from '../domain/clock.ts';
import { TestData, type AssetSeed, type CategorySeed, type UserSeed } from './test-data.ts';

/**
 * Test-only routes (P-13). Loaded only when GEOASSETS_TEST_ROUTES=1, and this folder is left out of the delivery
 * build (tsconfig.build-server.json), so a delivered app cannot expose them. E2E tests seed their data here.
 */
export function testRoutes(api: FastifyInstance, { db, clock }: { db: Db; clock: Clock }): void {
  const data = new TestData(db, clock);

  // P-08 check: an unexpected error must reach the client as a problem with a traceId and no stack.
  api.get('/_test/throw', async () => {
    throw new Error('Forced test failure');
  });

  api.post<{ Body: UserSeed }>('/_test/users', async (request) => {
    const u = await data.user(request.body);
    return { id: u.Id, username: u.Username, role: u.Role, active: u.Active === 1, version: u.Version };
  });
  api.post<{ Body: CategorySeed }>('/_test/categories', async (request) => {
    const c = data.category(request.body);
    return { id: c.Id, nameAr: c.NameAr, nameEn: c.NameEn, version: c.Version };
  });
  api.post<{ Body: AssetSeed }>('/_test/assets', async (request) => {
    const a = data.asset(request.body);
    return { id: a.Id, number: a.Number, name: a.Name, version: a.Version };
  });
}
