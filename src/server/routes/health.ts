import type { FastifyInstance } from 'fastify';

/** `GET /api/health`: the process is up and serving (T-01; used by the E2E web server check). */
export function healthRoutes(api: FastifyInstance): void {
  api.get('/health', { config: { access: 'public' } }, async () => ({ status: 'ok' }));
}
