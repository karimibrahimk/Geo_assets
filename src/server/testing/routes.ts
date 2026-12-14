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
  // Test routes are public: they exist only in test runs (P-13).
  const open = { config: { access: 'public' as const } };
  api.get('/_test/throw', open, async () => {
    throw new Error('Forced test failure');
  });

  api.post<{ Body: UserSeed }>('/_test/users', open, async (request) => {
    const u = await data.user(request.body);
    return { id: u.Id, username: u.Username, role: u.Role, active: u.Active === 1, version: u.Version };
  });
  api.post<{ Body: CategorySeed }>('/_test/categories', open, async (request) => {
    const c = data.category(request.body);
    return { id: c.Id, nameAr: c.NameAr, nameEn: c.NameEn, version: c.Version };
  });
  api.post<{ Body: AssetSeed }>('/_test/assets', open, async (request) => {
    const a = data.asset(request.body);
    return { id: a.Id, number: a.Number, name: a.Name, version: a.Version };
  });

  // T-05 / UF-02: an E2E test changes a signed-in user's role or status, as an Admin would from T-07.
  api.patch<{ Params: { id: string }; Body: { role?: 'ADMIN' | 'VIEWER'; active?: boolean } }>('/_test/users/:id', open, async (request) => {
    const { role, active } = request.body;
    if (role) db.prepare('UPDATE Users SET Role = ? WHERE Id = ?').run(role, Number(request.params.id));
    if (active !== undefined) db.prepare('UPDATE Users SET Active = ? WHERE Id = ?').run(active ? 1 : 0, Number(request.params.id));
    return { ok: true };
  });

  // T-05: an Admin-only probe, so the guard's Admin policy is tested before the first management route (T-06) exists.
  api.get('/_test/admin-probe', { config: { access: 'admin' } }, async (request) => ({ userId: request.user?.id }));
  api.post('/_test/admin-probe', { config: { access: 'admin' } }, async (request) => ({ userId: request.user?.id }));
}
