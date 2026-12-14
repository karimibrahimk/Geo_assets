import pkg from '../../package.json' with { type: 'json' };
import { buildApp } from './app.ts';
import { isCommand, runCommand } from './cli/commands.ts';
import { loadConfig } from './config.ts';
import { openDb } from './db/database.ts';
import { systemClock } from './domain/clock.ts';
import { loadKsaBorder } from './domain/ksa-border.ts';
import { LogEvents } from './logging/log-events.ts';
import { createLogger } from './logging/logger.ts';

/**
 * Entry point (ADR-0014). `main migrate` / `main seed …` run a command and exit; with no arguments the web server
 * starts. `setup-admin <username>` creates the first Admin.
 */
const version = pkg.version;
const config = loadConfig();
const args = process.argv.slice(2);

if (isCommand(args)) {
  process.exitCode = await runCommand(args, {
    openDb: () => openDb(config.dbPath),
    clock: systemClock,
    loadBorder: () => loadKsaBorder(config.ksaBorderPath),
    print: (line) => console.log(line),
    printError: (line) => console.error(line),
  });
} else {
  const logger = await createLogger(config.logDir, config.development);
  const db = openDb(config.dbPath);
  let app;
  try {
    app = await buildApp({ config, logger, db, clock: systemClock });
  } catch (error) {
    console.error((error as Error).message);
    db.close();
    process.exit(1);
  }

  const stop = async (): Promise<void> => {
    logger.info({ event: LogEvents.AppStopping, version }, 'GeoAssets stopping');
    await app.close();
    db.close();
    process.exit(0);
  };
  process.once('SIGINT', () => void stop());
  process.once('SIGTERM', () => void stop());

  await app.listen({ host: config.host, port: config.port });
  logger.info({ event: LogEvents.AppStarted, version }, 'GeoAssets started');
}
