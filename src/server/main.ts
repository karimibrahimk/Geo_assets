import pkg from '../../package.json' with { type: 'json' };
import { buildApp } from './app.ts';
import { loadConfig } from './config.ts';
import { LogEvents } from './logging/log-events.ts';
import { createLogger } from './logging/logger.ts';

/** Entry point: starts the web server (ADR-0014). The `migrate` / `seed` / `setup-admin` commands arrive in T-02 and T-04. */
const version = pkg.version;
const config = loadConfig();
const logger = await createLogger(config.logDir, config.development);
const app = await buildApp({ config, logger });

const stop = async (): Promise<void> => {
  logger.info({ event: LogEvents.AppStopping, version }, 'GeoAssets stopping');
  await app.close();
  process.exit(0);
};
process.once('SIGINT', () => void stop());
process.once('SIGTERM', () => void stop());

await app.listen({ host: config.host, port: config.port });
logger.info({ event: LogEvents.AppStarted, version }, 'GeoAssets started');
