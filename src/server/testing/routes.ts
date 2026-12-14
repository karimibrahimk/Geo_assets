import type { FastifyInstance } from 'fastify';

/**
 * Test-only routes (P-13). Loaded only when GEOASSETS_TEST_ROUTES=1, and this folder is left out of the delivery
 * build (tsconfig.build-server.json), so a delivered app cannot expose them.
 */
export function testRoutes(api: FastifyInstance): void {
  // P-08 check: an unexpected error must reach the client as a problem with a traceId and no stack.
  api.get('/_test/throw', async () => {
    throw new Error('Forced test failure');
  });
}
