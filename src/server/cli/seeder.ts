import { randomInt } from 'node:crypto';
import { assetSearchKey } from '../../common/fold.ts';
import { generatePassword, hashPassword } from '../auth/passwords.ts';
import { reserveAssetNumbers } from '../db/asset-numbers.ts';
import { inTransaction, type Db } from '../db/database.ts';
import { addDays, riyadhDate, type Clock } from '../domain/clock.ts';
import type { KsaBorder } from '../domain/ksa-border.ts';

/**
 * Demo data (NFR-009, FR-024, ADR-0014): the 3 demo categories, a demo Admin and Viewer with generated passwords,
 * and sample assets at points inside the KSA border. Safe to run again: categories and demo users are created once;
 * assets are added on each run.
 */

/** Engineering default for a quick demo; performance runs pass `--assets` (tech spec §8). Not a business number. */
export const DEFAULT_SEED_ASSETS = 200;
/** Tech spec §8: N active assets plus 5% archived (10,000 + 500). */
const ARCHIVED_PER_ACTIVE = 20;

// FR-024: light poles, trees, guide signs (AR names as in the approved prototype).
export const DEMO_CATEGORIES = [
  { ar: 'أعمدة الإنارة', en: 'Light poles', assetPrefix: 'عمود إنارة' },
  { ar: 'الأشجار', en: 'Trees', assetPrefix: 'شجرة' },
  { ar: 'اللوحات الإرشادية', en: 'Guide signs', assetPrefix: 'لوحة إرشادية' },
] as const;

const CITIES = [
  { name: 'الرياض', lat: 24.7136, lng: 46.6753, weight: 30 },
  { name: 'جدة', lat: 21.5292, lng: 39.196, weight: 18 },
  { name: 'مكة المكرمة', lat: 21.3891, lng: 39.8579, weight: 8 },
  { name: 'المدينة المنورة', lat: 24.5247, lng: 39.5692, weight: 7 },
  { name: 'الدمام', lat: 26.4207, lng: 50.0888, weight: 8 },
  { name: 'الخبر', lat: 26.2172, lng: 50.1971, weight: 4 },
  { name: 'الطائف', lat: 21.2703, lng: 40.4158, weight: 4 },
  { name: 'أبها', lat: 18.2164, lng: 42.5053, weight: 3 },
  { name: 'تبوك', lat: 28.3835, lng: 36.5662, weight: 3 },
  { name: 'حائل', lat: 27.5114, lng: 41.7208, weight: 2 },
  { name: 'بريدة', lat: 26.326, lng: 43.975, weight: 3 },
  { name: 'جازان', lat: 16.8892, lng: 42.5511, weight: 2 },
  { name: 'نجران', lat: 17.5656, lng: 44.2289, weight: 2 },
  { name: 'الهفوف', lat: 25.3833, lng: 49.5867, weight: 3 },
  { name: 'الجبيل', lat: 27.0046, lng: 49.646, weight: 2 },
  { name: 'ينبع', lat: 24.089, lng: 38.0618, weight: 1 },
] as const;
const TOTAL_WEIGHT = CITIES.reduce((sum, c) => sum + c.weight, 0);

export interface SeedOptions {
  assets: number;
  users: number;
}

export interface SeedDeps {
  db: Db;
  clock: Clock;
  border: KsaBorder;
  /** Console output. Generated passwords are printed here once and never logged. */
  print: (line: string) => void;
}

export async function seed({ db, clock, border, print }: SeedDeps, options: SeedOptions): Promise<void> {
  const started = performance.now();
  const now = clock.now().toISOString();

  const categoryIds = ensureCategories(db, now, print);
  await ensureDemoUser(db, 'admin', 'مسؤول تجريبي', 'ADMIN', now, print);
  await ensureDemoUser(db, 'viewer', 'مستخدم عرض تجريبي', 'VIEWER', now, print);
  if (options.users > 0) {
    await addVolumeUsers(db, options.users, now);
    print(`Added ${options.users} volume accounts (random passwords, not printed; for measurements only).`);
  }

  const archived = Math.floor(options.assets / ARCHIVED_PER_ACTIVE);
  addAssets(db, clock, border, categoryIds, options.assets, archived, now);
  const seconds = ((performance.now() - started) / 1000).toFixed(1);
  print(`Added ${options.assets} active and ${archived} archived sample assets in ${seconds} s.`);
}

function ensureCategories(db: Db, now: string, print: (line: string) => void): number[] {
  return DEMO_CATEGORIES.map((c) => {
    const key = c.en.toUpperCase();
    const existing = db.prepare('SELECT Id FROM Categories WHERE NameEnKey = ?').get(key) as { Id: number } | undefined;
    if (existing) return existing.Id;
    const row = db
      .prepare('INSERT INTO Categories (NameAr, NameEn, NameEnKey, CreatedAt, UpdatedAt) VALUES (?, ?, ?, ?, ?) RETURNING Id')
      .get(c.ar, c.en, key, now, now) as { Id: number };
    print(`Category added: ${c.en} / ${c.ar}`);
    return row.Id;
  });
}

async function ensureDemoUser(db: Db, username: string, fullName: string, role: string, now: string, print: (line: string) => void): Promise<void> {
  const key = username.toUpperCase();
  if (db.prepare('SELECT 1 FROM Users WHERE UsernameKey = ?').get(key)) return;
  const password = generatePassword();
  const hash = await hashPassword(password);
  db.prepare(
    'INSERT INTO Users (Username, UsernameKey, FullName, Role, PasswordHash, CreatedAt, UpdatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(username, key, fullName, role, hash, now, now);
  print(`Demo ${role} account: ${username} / ${password}   (shown once; not stored anywhere else)`);
}

async function addVolumeUsers(db: Db, count: number, now: string): Promise<void> {
  // One hash shared by all volume accounts: hashing 250 times at 220,000 iterations would only slow the seed.
  const hash = await hashPassword(generatePassword());
  const start = (db.prepare('SELECT COUNT(*) AS n FROM Users').get() as { n: number }).n;
  const insert = db.prepare(
    'INSERT INTO Users (Username, UsernameKey, FullName, Role, PasswordHash, CreatedAt, UpdatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
  );
  inTransaction(db, () => {
    for (let i = 0; i < count; i++) {
      const n = start + i + 1;
      const username = `user${String(n).padStart(4, '0')}`;
      insert.run(username, username.toUpperCase(), `مستخدم ${n}`, i % 10 === 0 ? 'ADMIN' : 'VIEWER', hash, now, now);
    }
  });
}

function addAssets(db: Db, clock: Clock, border: KsaBorder, categoryIds: number[], active: number, archived: number, now: string): void {
  const total = active + archived;
  if (total === 0) return;
  const today = riyadhDate(clock.now());
  const insert = db.prepare(
    `INSERT INTO Assets (Number, Name, CategoryId, Status, Lat, Lng, RegisteredOn, Archived, SearchKey, CreatedAt, UpdatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  inTransaction(db, () => {
    const numbers = reserveAssetNumbers(db, total);
    numbers.forEach((number, i) => {
      const city = pickCity();
      const [lat, lng] = pointNear(border, city.lat, city.lng);
      const c = randomInt(categoryIds.length);
      const name = `${DEMO_CATEGORIES[c]?.assetPrefix} - ${city.name} ${String(i + 1).padStart(4, '0')}`;
      insert.run(
        number,
        name,
        categoryIds[c] as number,
        pickStatus(),
        round7(lat),
        round7(lng),
        addDays(today, -randomInt(3 * 365)),
        i >= active ? 1 : 0,
        assetSearchKey(number, name),
        now,
        now,
      );
    });
  });
}

function pickCity(): (typeof CITIES)[number] {
  let pick = randomInt(TOTAL_WEIGHT);
  for (const city of CITIES) {
    pick -= city.weight;
    if (pick < 0) return city;
  }
  return CITIES[0];
}

/** A point within about 8 km of the city centre that is inside the KSA border (coastal cities: no points at sea). */
function pointNear(border: KsaBorder, lat: number, lng: number): [number, number] {
  for (let attempt = 0; attempt < 100; attempt++) {
    const candidate: [number, number] = [lat + (Math.random() * 2 - 1) * 0.08, lng + (Math.random() * 2 - 1) * 0.08];
    if (border.contains(round7(candidate[0]), round7(candidate[1]))) return candidate;
  }
  return [lat, lng];
}

function pickStatus(): string {
  const n = randomInt(100);
  return n < 80 ? 'GOOD' : n < 95 ? 'MAINT' : 'OUT';
}

/** 7 decimals ≈ 1.1 cm: the stored precision (ADR-0018). */
export function round7(value: number): number {
  return Math.round(value * 1e7) / 1e7;
}
