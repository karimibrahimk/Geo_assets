import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import pino, { type Logger } from 'pino';
import roll from 'pino-roll';

/**
 * Logs (ADR-0011, P-12): JSON lines in LOG_DIR/app.YYYY-MM-DD.N.json, one file per day, 30 kept.
 * Never passwords, cookies, session ids or keys: the cookie header is redacted here, and code never logs secrets.
 */
export async function createLogger(logDir: string, toConsole: boolean): Promise<Logger> {
  mkdirSync(logDir, { recursive: true });
  const file = await roll({
    // The extension must be part of the name: pino-roll 4.0.0 ignores its `extension` option.
    file: join(logDir, 'app.json'),
    frequency: 'daily',
    dateFormat: 'yyyy-MM-dd',
    limit: { count: 30, removeOtherLogFiles: true },
    mkdir: true,
    // Synchronous writes: the volume is small, a crash loses no line, and a line is on disk when the call returns.
    sync: true,
  });
  const streams: pino.StreamEntry[] = [{ stream: file }];
  if (toConsole) {
    streams.push({ stream: process.stdout });
  }
  return pino(
    {
      level: 'info',
      redact: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]'],
      timestamp: pino.stdTimeFunctions.isoTime,
    },
    pino.multistream(streams),
  );
}

/** Tests read the log files right after a request: wait until the file stream has written everything. */
export async function flushLogger(logger: Logger): Promise<void> {
  await new Promise<void>((done) => logger.flush(() => done()));
}
