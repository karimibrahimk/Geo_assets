import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import type { Logger } from 'pino';
import { buildApp } from '../../../src/server/app.ts';
import { loadConfig, type Config } from '../../../src/server/config.ts';
import { migrate, openDb, type Db } from '../../../src/server/db/database.ts';
import { systemClock, type Clock } from '../../../src/server/domain/clock.ts';
import { loadKsaBorder, type KsaBorder } from '../../../src/server/domain/ksa-border.ts';
import { createLogger, flushLogger } from '../../../src/server/logging/logger.ts';
import { TestData } from '../../../src/server/testing/test-data.ts';

/**
 * One app per test file (P-13): its own temporary folder with a fresh SQLite database (created by the migrations)
 * and the log files, removed at the end. Requests go through Fastify `inject()` (in process, no network).
 */
export interface TestApp {
  app: FastifyInstance;
  config: Config;
  db: Db;
  data: TestData;
  /** All JSON log lines written so far. */
  readLogs(): Promise<Record<string, unknown>[]>;
  close(): Promise<void>;
}

export interface TestOptions {
  clock?: Clock;
  config?: Partial<Config>;
}

/** The border file is 3 MB: parsed once per test file, not once per app. */
let border: KsaBorder | undefined;

export function tempFolder(): { root: string; remove: () => void } {
  const root = mkdtempSync(join(tmpdir(), 'geoassets-test-'));
  return { root, remove: () => rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }) };
}

export function testConfig(root: string, overrides: Partial<Config> = {}): Config {
  return {
    ...loadConfig({}),
    logDir: join(root, 'logs'),
    dataDir: join(root, 'data'),
    dbPath: join(root, 'data', 'geoassets.db'),
    clientDir: join(root, 'no-client'),
    testRoutes: true,
    ...overrides,
  };
}

export async function startTestApp(options: TestOptions = {}): Promise<TestApp> {
  const folder = tempFolder();
  const config = testConfig(folder.root, options.config);
  const clock = options.clock ?? systemClock;
  const db = openDb(config.dbPath);
  migrate(db);
  const logger: Logger = await createLogger(config.logDir, false);
  const app = await buildApp({ config, logger, db, clock, border: (border ??= loadKsaBorder(config.ksaBorderPath)) });
  await app.ready();

  return {
    app,
    config,
    db,
    data: new TestData(db, clock),
    async readLogs() {
      await flushLogger(logger);
      return readLogFiles(config.logDir);
    },
    async close() {
      await app.close();
      await flushLogger(logger);
      db.close();
      folder.remove();
    },
  };
}

export function readLogFiles(logDir: string): Record<string, unknown>[] {
  return readdirSync(logDir)
    .filter((f) => f.endsWith('.json'))
    .flatMap((f) => readFileSync(join(logDir, f), 'utf8').split('\n'))
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as Record<string, unknown>);
}

let counter = 0;
/** A name no other test uses. */
export function unique(prefix: string): string {
  counter += 1;
  return `${prefix}${String(counter).padStart(4, '0')}${process.pid % 1000}`;
}
