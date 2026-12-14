import type { Db } from '../db/database.ts';
import { migrate, pendingMigrations } from '../db/database.ts';
import type { Clock } from '../domain/clock.ts';
import type { KsaBorder } from '../domain/ksa-border.ts';
import { generatePassword, hashPassword } from '../auth/passwords.ts';
import { checkUsername, normaliseName } from '../../common/user-rules.ts';
import { DEFAULT_SEED_ASSETS, seed, type SeedOptions } from './seeder.ts';

/**
 * Commands of the delivered app (ADR-0014): `migrate`, `seed [--assets N] [--users N]` and `setup-admin <username>` (the first
 * Admin, with a one-time generated password; there is no default password). Output goes to the console; generated
 * passwords are printed once and never logged.
 */
export const COMMANDS = ['migrate', 'seed', 'setup-admin'] as const;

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
      case 'setup-admin': {
        const username = normaliseName(args[1]);
        if (args.length !== 2 || checkUsername(username)) {
          deps.printError('Usage: setup-admin <username>  (3–30 characters: English letters, digits, . _ -)');
          return 2;
        }
        if (pendingMigrations(db).length > 0) {
          deps.printError("The database has pending migrations. Run 'migrate' first.");
          return 1;
        }
        if (db.prepare('SELECT 1 FROM Users WHERE UsernameKey = ?').get(username.toUpperCase())) {
          deps.printError(`The username '${username}' already exists.`);
          return 1;
        }
        const password = generatePassword();
        const now = deps.clock.now().toISOString();
        db.prepare(
          `INSERT INTO Users (Username, UsernameKey, FullName, Role, Active, PasswordHash, CreatedAt, UpdatedAt) VALUES (?, ?, ?, 'ADMIN', 1, ?, ?, ?)`,
        ).run(username, username.toUpperCase(), username, await hashPassword(password), now, now);
        deps.print(`Admin '${username}' created. One-time password (shown once, change it by asking another Admin to reset it): ${password}`);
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
