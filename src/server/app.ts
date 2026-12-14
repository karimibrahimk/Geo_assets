import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import fastifyCookie from '@fastify/cookie';
import fastifyMultipart from '@fastify/multipart';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyBaseLogger, type FastifyError, type FastifyInstance } from 'fastify';
import type { Logger } from 'pino';
import type { Config } from './config.ts';
import { pendingMigrations, type Db } from './db/database.ts';
import type { Clock } from './domain/clock.ts';
import { codeForStatus, DomainError, ErrorCodes, problem } from './errors/problems.ts';
import { SECURITY_HEADERS } from './security.ts';
import { LogEvents } from './logging/log-events.ts';
import { SignInThrottle } from './auth/throttle.ts';
import { installGuard, type RouteEntry } from './auth/guard.ts';
import { authRoutes, cookieOptions } from './routes/auth.ts';
import { healthRoutes } from './routes/health.ts';
import { miscRoutes } from './routes/misc.ts';
import { assetRoutes } from './routes/assets.ts';
import { loadKsaBorder, type KsaBorder } from './domain/ksa-border.ts';
import { categoryRoutes } from './routes/categories.ts';
import { userRoutes } from './routes/users.ts';
import { imageRoutes } from './routes/images.ts';
import { ensureImageDir, MAX_IMAGE_BYTES, sweepImages } from './images/images.ts';

declare module 'fastify' {
  interface FastifyInstance {
    /** Every /api route with its access policy (T-05); read by the permission matrix test. */
    routeRegistry: RouteEntry[];
  }
}

export interface AppDeps {
  config: Config;
  logger: Logger;
  db: Db;
  clock: Clock;
  /** The KSA border (ADR-0006); loaded from the configured file when not given. */
  border?: KsaBorder;
}

/**
 * One process serves the JSON API under /api and the built SPA (ADR-0001, ADR-0019).
 * Every error leaves as a problem with `code` and `traceId` (P-08).
 */
export async function buildApp({ config, logger, db, clock, border }: AppDeps): Promise<FastifyInstance> {
  // ADR-0014: the app refuses to start while a migration is pending, and says why.
  const pending = pendingMigrations(db);
  if (pending.length > 0) {
    logger.fatal({ event: LogEvents.MigrationsPending, pending }, "Pending migrations; run 'migrate' first");
    throw new Error(`The database has pending migrations (${pending.join(', ')}). Run 'migrate' first.`);
  }
  logger.info({ event: LogEvents.MigrationsChecked }, 'Migrations checked');

  const ksa = border ?? loadKsaBorder(config.ksaBorderPath);
  logger.info({ event: LogEvents.BorderLoaded }, 'KSA border loaded');

  const app = Fastify({
    loggerInstance: logger as FastifyBaseLogger,
    genReqId: () => randomUUID(),
    // BUG-01: the largest JSON body is far below this (notes are 1,000 characters); uploads are multipart and have their own limit.
    bodyLimit: 256 * 1024,
  });

  app.setErrorHandler((error: FastifyError | DomainError, request, reply) => {
    if (error instanceof DomainError) {
      // ADR-0011: a concurrency refusal is logged with the route (record type and id are in the address).
      if (error.code === ErrorCodes.Stale) {
        request.log.warn({ event: LogEvents.ConcurrencyRefused, method: request.method, url: request.url, userId: (request.user as { id: number } | undefined)?.id }, 'Concurrent change refused');
      }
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

  // T-32: the same security headers on every answer, including errors and the SPA files.
  app.addHook('onSend', async (_request, reply) => {
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) reply.header(name, value);
  });

  await app.register(fastifyCookie);
  // FR-015: one image of at most 5 MB (the limit marks the file `truncated`, the route answers 413), a small `data` JSON field.
  await app.register(fastifyMultipart, { throwFileSizeLimit: false, limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 3, fieldSize: 64 * 1024, parts: 6 } });
  ensureImageDir(config.dataDir);

  // CSRF (ADR-0007): a change request with a body must be JSON. A cross-site form can only send form or text bodies,
  // and the cookie is SameSite=Strict as well. The one exception is the asset image upload (multipart, FR-015), which
  // also needs an Origin header that names this same host.
  const changeMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
  const uploadPath = /^\/api\/assets(\/\d+)?(\?.*)?$/;
  app.addHook('onRequest', async (request) => {
    if (!changeMethods.has(request.method) || !request.url.startsWith('/api/')) return;
    const type = request.headers['content-type'];
    const length = Number(request.headers['content-length'] ?? 0);
    if (type === undefined && length === 0) return;
    if (/^application\/json\b/i.test(type ?? '')) return;
    const upload = /^multipart\/form-data\b/i.test(type ?? '') && (request.method === 'POST' || request.method === 'PATCH') && uploadPath.test(request.url);
    if (!upload) throw new DomainError(415, ErrorCodes.UnsupportedMedia);
    let sameOrigin = false;
    try {
      sameOrigin = request.headers.origin !== undefined && new URL(request.headers.origin).host === request.headers.host;
    } catch {
      // A malformed Origin is the same as a wrong one.
    }
    if (!sameOrigin) throw new DomainError(403, ErrorCodes.Forbidden);
  });

  // T-05: after the cookie parser and the CSRF check; every /api route must declare its access policy.
  const registry = installGuard(app, { db, clock, cookieOptions });
  app.decorate('routeRegistry', registry);

  const throttle = new SignInThrottle();
  await app.register(
    async (api) => {
      healthRoutes(api);
      authRoutes(api, { db, clock, throttle });
      userRoutes(api, { db, clock });
      categoryRoutes(api, { db, clock });
      assetRoutes(api, { db, clock, border: ksa, dataDir: config.dataDir });
      imageRoutes(api, { dataDir: config.dataDir });
      miscRoutes(api, { db, config });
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

  // ADR-0009: the orphan sweeper runs at start-up and once a day.
  const sweep = (): void => {
    sweepImages(db, config.dataDir, clock.now()).then(
      (removed) => removed.length > 0 && logger.info({ event: LogEvents.ImagesSwept, removed: removed.length }, 'Orphan image files removed'),
      (error: unknown) => logger.error({ event: LogEvents.UnhandledError, err: error }, 'Image sweep failed'),
    );
  };
  sweep();
  const daily = setInterval(sweep, 24 * 60 * 60 * 1000);
  daily.unref();
  app.addHook('onClose', async () => clearInterval(daily));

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
