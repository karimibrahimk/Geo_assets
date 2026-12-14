/**
 * Fixed event ids per event type (ADR-0011, tech spec P-12). Written as the `event` field of a log line.
 * Ids are never reused. Operational 1xxx, technical 2xxx, security 3xxx, user management 4xxx.
 */
export const LogEvents = {
  AppStarted: 1000,
  AppStopping: 1001,
  MigrationsChecked: 1002,
  MigrationsPending: 1003,
  BorderLoaded: 1004,
  ImagesSwept: 1005,
  UnhandledError: 2000,
  ConcurrencyRefused: 2001,
  ImageFileMissing: 2002,
  ImageFileNotDeleted: 2003,
  SignInSucceeded: 3000,
  SignInFailed: 3001,
  SignInThrottled: 3002,
  SignedOut: 3003,
  AccessDenied: 3004,
  UserCreated: 4000,
  UserUpdated: 4001,
  UserDeactivated: 4002,
  UserReactivated: 4003,
  PasswordReset: 4004,
  CategoryCreated: 5000,
  CategoryRenamed: 5001,
  CategoryDeleted: 5002,
  AssetCreated: 6000,
  AssetUpdated: 6001,
  AssetArchived: 6002,
  ImageRejected: 6003,
} as const;
