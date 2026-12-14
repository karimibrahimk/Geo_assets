import { resolve } from 'node:path';

/**
 * Settings come from environment variables only (tech spec §5: no secrets in git).
 * Relative paths are resolved from the working folder the app is started in.
 */
export interface Config {
  host: string;
  port: number;
  /** Development prints logs to the console too; production writes files only. */
  development: boolean;
  logDir: string;
  dataDir: string;
  /** The SQLite database file (ADR-0019). */
  dbPath: string;
  /** The KSA border polygon (ADR-0006). */
  ksaBorderPath: string;
  /** Built SPA files (Vite output). Missing folder = API only (tests). */
  clientDir: string;
  /** Test-only seeding routes (P-13). Never set in delivery; the delivery build does not contain them. */
  testRoutes: boolean;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const dataDir = resolve(env.DATA_DIR ?? 'data');
  return {
    host: env.HOST ?? 'localhost',
    port: Number(env.PORT ?? 5072),
    development: env.NODE_ENV === 'development',
    logDir: resolve(env.LOG_DIR ?? 'logs'),
    dataDir,
    dbPath: resolve(env.DB_PATH ?? resolve(dataDir, 'geoassets.db')),
    ksaBorderPath: resolve(env.KSA_BORDER_PATH ?? 'data/ksa-adm0.geojson'),
    clientDir: resolve(env.CLIENT_DIR ?? 'dist/client'),
    testRoutes: env.GEOASSETS_TEST_ROUTES === '1',
  };
}
