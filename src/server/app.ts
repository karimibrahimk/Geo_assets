import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyBaseLogger, type FastifyError, type FastifyInstance } from 'fastify';
import type { Logger } from 'pino';
import type { Config } from './config.ts';
import { pendingMigrations, type Db } from './db/database.ts';
import type { Clock } from './domain/clock.ts';
import { codeForStatus, DomainError, ErrorCodes, problem } from './errors/problems.ts';
import { LogEvents } from './logging/log-events.ts';
import { healthRoutes } from './routes/health.ts';

export interface AppDeps {
  config: Config;
  logger: Logger;
  db: Db;
  clock: Clock;
}

/**
 * One process serves the JSON API under /api and the built SPA (ADR-0001, ADR-0019).
 * Every error leaves as a problem with `code` and `traceId` (P-08).
 */
export async function buildApp({ config, logger, db, clock }: AppDeps): Promise<FastifyInstance> {
  // ADR-0014: the app refuses to start while a migration is pending, and says why.
  const pending = pendingMigrations(db);
  if (pending.length > 0) {
    logger.fatal({ event: LogEvents.MigrationsPending, pending }, "Pending migrations; run 'migrate' first");
    throw new Error(`The database has pending migrations (${pending.join(', ')}). Run 'migrate' first.`);
  }
  logger.info({ event: LogEvents.MigrationsChecked }, 'Migrations checked');

  const app = Fastify({
    loggerInstance: logger as FastifyBaseLogger,
    genReqId: () => randomUUID(),
  });

  app.setErrorHandler((error: FastifyError | DomainError, request, reply) => {
    if (error instanceof DomainError) {
      return reply
        .code(error.status)
        .type('application/problem+json')
        .send(problem(error.status, error.code, request.id, error.errors));
    }
    const status = error.statusCode !== undefined && error.statusCode >= 400 && error.statusCode < 500 ? error.statusCode : 500;
    if (status === 500) {
      request.log.error({ event: LogEvents.UnhandledError, err: error, traceId: request.id }, 'Unhandled error');
    }
    return reply.code(status).type('application/problem+json').send(problem(status, codeForStatus(status), request.id));
  });

  await app.register(
    async (api) => {
      healthRoutes(api);
      if (config.testRoutes) {
        // Built from a variable so the compiler neither follows nor emits it: the delivery build has no testing/ folder.
        const ext = import.meta.url.endsWith('.ts') ? '.ts' : '.js';
        const testing = (await import(/* @vite-ignore */ `./testing/routes${ext}`)) as {
          testRoutes: (api: FastifyInstance, deps: { db: Db; clock: Clock }) => void;
        };
        testing.testRoutes(api, { db, clock });
      }
    },
    { prefix: '/api' },
  );

  const hasClient = existsSync(config.clientDir);
  if (hasClient) {
    await app.register(fastifyStatic, { root: config.clientDir, wildcard: false });
  }

  // Unknown /api addresses are a 404 problem, never the SPA page. Other GET addresses are SPA routes (deep links).
  app.setNotFoundHandler((request, reply) => {
    if (hasClient && request.method === 'GET' && !request.url.startsWith('/api/') && request.url !== '/api') {
      return reply.type('text/html').sendFile('index.html');
    }
    return reply.code(404).type('application/problem+json').send(problem(404, ErrorCodes.NotFound, request.id));
  });

  return app;
}
