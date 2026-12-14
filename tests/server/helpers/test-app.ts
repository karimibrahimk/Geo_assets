import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import type { Logger } from 'pino';
import { buildApp } from '../../../src/server/app.ts';
import { loadConfig, type Config } from '../../../src/server/config.ts';
import { createLogger, flushLogger } from '../../../src/server/logging/logger.ts';

/**
 * One app per test file (P-13): its own temporary folder for logs and data, removed at the end.
 * Requests go through Fastify `inject()` (in process, no network).
 */
export interface TestApp {
  app: FastifyInstance;
  config: Config;
  /** All JSON log lines written so far. */
  readLogs(): Promise<Record<string, unknown>[]>;
  close(): Promise<void>;
}

export async function startTestApp(overrides: Partial<Config> = {}): Promise<TestApp> {
  const root = mkdtempSync(join(tmpdir(), 'geoassets-test-'));
  const config: Config = {
    ...loadConfig({}),
    logDir: join(root, 'logs'),
    dataDir: join(root, 'data'),
    dbPath: join(root, 'data', 'geoassets.db'),
    clientDir: join(root, 'no-client'),
    testRoutes: true,
    ...overrides,
  };
  const logger: Logger = await createLogger(config.logDir, false);
  const app = await buildApp({ config, logger });
  await app.ready();

  return {
    app,
    config,
    async readLogs() {
      await flushLogger(logger);
      return readdirSync(config.logDir)
        .filter((f) => f.endsWith('.json'))
        .flatMap((f) => readFileSync(join(config.logDir, f), 'utf8').split('\n'))
        .filter((line) => line.trim() !== '')
        .map((line) => JSON.parse(line) as Record<string, unknown>);
    },
    async close() {
      await app.close();
      await flushLogger(logger);
      rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    },
  };
}
