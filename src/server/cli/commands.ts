import type { Db } from '../db/database.ts';
import { migrate, pendingMigrations } from '../db/database.ts';
import type { Clock } from '../domain/clock.ts';
import type { KsaBorder } from '../domain/ksa-border.ts';
import { DEFAULT_SEED_ASSETS, seed, type SeedOptions } from './seeder.ts';

/**
 * Commands of the delivered app (ADR-0014): `migrate` and `seed [--assets N] [--users N]`. `setup-admin` comes with
 * T-04. Output goes to the console; generated passwords are printed once and never logged.
 */
export const COMMANDS = ['migrate', 'seed'] as const;

export function isCommand(args: readonly string[]): boolean {
  return (COMMANDS as readonly string[]).includes(args[0] ?? '');
}

export interface CommandDeps {
  openDb: () => Db;
  clock: Clock;
  loadBorder: () => KsaBorder;
  print: (line: string) => void;
  printError: (line: string) => void;
}

/** Returns the process exit code: 0 done, 1 refused (pending migrations), 2 bad arguments. */
export async function runCommand(args: readonly string[], deps: CommandDeps): Promise<number> {
  const db = deps.openDb();
  try {
    switch (args[0]) {
      case 'migrate': {
        const applied = migrate(db, deps.clock.now());
        deps.print(
          applied.length === 0
            ? 'No pending migrations; the database is up to date.'
            : `Applied ${applied.length} migration(s): ${applied.join(', ')}`,
        );
        return 0;
      }
      case 'seed': {
        const options = parseSeedArgs(args.slice(1));
        if (!options) {
          deps.printError('Usage: seed [--assets N] [--users N]');
          return 2;
        }
        if (pendingMigrations(db).length > 0) {
          deps.printError("The database has pending migrations. Run 'migrate' first.");
          return 1;
        }
        await seed({ db, clock: deps.clock, border: deps.loadBorder(), print: deps.print }, options);
        return 0;
      }
      default:
        deps.printError(`Unknown command. Commands: ${COMMANDS.join(', ')}`);
        return 2;
    }
  } finally {
    db.close();
  }
}

export function parseSeedArgs(args: readonly string[]): SeedOptions | undefined {
  const options: SeedOptions = { assets: DEFAULT_SEED_ASSETS, users: 0 };
  for (let i = 0; i < args.length; i += 2) {
    const flag = args[i];
    const value = args[i + 1];
    if ((flag !== '--assets' && flag !== '--users') || value === undefined || !/^\d+$/.test(value)) return undefined;
    options[flag === '--assets' ? 'assets' : 'users'] = Number(value);
  }
  return options;
}
