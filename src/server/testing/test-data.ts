import { assetSearchKey } from '../../common/fold.ts';
import { hashPassword } from '../auth/passwords.ts';
import { nextAssetNumber } from '../db/asset-numbers.ts';
import { inTransaction, type Db } from '../db/database.ts';
import { riyadhDate, type Clock } from '../domain/clock.ts';

/**
 * Test-data builders (P-13). Used by the API tests (`given.*`) and by the test-only seeding routes for E2E.
 * They write straight to the database, never through another feature's screens. Not part of the delivery build.
 */
export const DEFAULT_TEST_PASSWORD = 'correct horse battery staple';

export interface UserSeed {
  username: string;
  role?: 'ADMIN' | 'VIEWER';
  active?: boolean;
  password?: string;
  fullName?: string;
}

export interface CategorySeed {
  nameAr: string;
  nameEn: string;
}

export interface AssetSeed {
  categoryId: number;
  lat?: number;
  lng?: number;
  name?: string;
  status?: string;
  archived?: boolean;
  registeredOn?: string;
  notes?: string | null;
}

export interface UserRow {
  Id: number;
  Username: string;
  UsernameKey: string;
  FullName: string;
  Role: string;
  Active: number;
  PasswordHash: string;
  Version: number;
}

export interface CategoryRow {
  Id: number;
  NameAr: string;
  NameEn: string;
  NameEnKey: string;
  Version: number;
}

export interface AssetRow {
  Id: number;
  Number: string;
  Name: string;
  CategoryId: number;
  Status: string;
  Lat: number;
  Lng: number;
  RegisteredOn: string;
  Archived: number;
  SearchKey: string;
  Version: number;
}

export class TestData {
  private readonly db: Db;
  private readonly clock: Clock;

  constructor(db: Db, clock: Clock) {
    this.db = db;
    this.clock = clock;
  }

  async user(seed: UserSeed): Promise<UserRow> {
    const now = this.clock.now().toISOString();
    const hash = await hashPassword(seed.password ?? DEFAULT_TEST_PASSWORD);
    const username = seed.username.trim();
    return this.db
      .prepare(
        `INSERT INTO Users (Username, UsernameKey, FullName, Role, Active, PasswordHash, CreatedAt, UpdatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`,
      )
      .get(
        username,
        username.toUpperCase(),
        seed.fullName ?? username,
        seed.role ?? 'VIEWER',
        seed.active === false ? 0 : 1,
        hash,
        now,
        now,
      ) as unknown as UserRow;
  }

  category(seed: CategorySeed): CategoryRow {
    const now = this.clock.now().toISOString();
    return this.db
      .prepare(
        `INSERT INTO Categories (NameAr, NameEn, NameEnKey, CreatedAt, UpdatedAt) VALUES (?, ?, ?, ?, ?) RETURNING *`,
      )
      .get(seed.nameAr, seed.nameEn, seed.nameEn.toUpperCase(), now, now) as unknown as CategoryRow;
  }

  /** An asset at a point; Riyadh by default (inside KSA). The number comes from the counter, as in production. */
  asset(seed: AssetSeed): AssetRow {
    const now = this.clock.now();
    const name = seed.name ?? 'Test asset';
    return inTransaction(this.db, () => {
      const number = nextAssetNumber(this.db);
      return this.db
        .prepare(
          `INSERT INTO Assets (Number, Name, CategoryId, Status, Lat, Lng, Notes, RegisteredOn, Archived, SearchKey,
             CreatedAt, UpdatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`,
        )
        .get(
          number,
          name,
          seed.categoryId,
          seed.status ?? 'GOOD',
          seed.lat ?? 24.7136,
          seed.lng ?? 46.6753,
          seed.notes ?? null,
          seed.registeredOn ?? riyadhDate(now),
          seed.archived ? 1 : 0,
          assetSearchKey(number, name),
          now.toISOString(),
          now.toISOString(),
        ) as unknown as AssetRow;
    });
  }
}
