/**
 * Schema migrations (ADR-0019 mapping of tech spec §3 and ADR-0014). Kept as code, not .sql files, so the delivery
 * build carries them. A migration is never edited after it is committed; a change is a new entry.
 *
 * Notes on the schema:
 * - STRICT tables: SQLite refuses a value of the wrong type.
 * - `…Key` columns hold the upper-case form, so the UNIQUE index refuses the same name in any letter case
 *   (BR-05 usernames, BR-14 English category names). `NameAr` uses the default BINARY collation: exact text (BR-14).
 * - Foreign keys use the default NO ACTION: a category in use, even by an archived asset, cannot be deleted.
 * - Lat / Lng are REAL; the server rounds to 7 decimals before any check or write (ADR-0018).
 * - `Counters` gives asset numbers (ADR-0008): incremented in the insert transaction, never goes back.
 */
export interface Migration {
  name: string;
  sql: string;
}

export const migrations: readonly Migration[] = [
  {
    name: '0001_initial',
    sql: `
CREATE TABLE Users (
  Id            INTEGER PRIMARY KEY,
  Username      TEXT    NOT NULL,
  UsernameKey   TEXT    NOT NULL,
  FullName      TEXT    NOT NULL,
  Role          TEXT    NOT NULL CONSTRAINT CK_Users_Role CHECK (Role IN ('ADMIN', 'VIEWER')),
  Active        INTEGER NOT NULL DEFAULT 1 CHECK (Active IN (0, 1)),
  PasswordHash  TEXT    NOT NULL,
  CreatedAt     TEXT    NOT NULL,
  UpdatedAt     TEXT    NOT NULL,
  Version       INTEGER NOT NULL DEFAULT 1
) STRICT;
CREATE UNIQUE INDEX UX_Users_UsernameKey ON Users (UsernameKey);

CREATE TABLE Sessions (
  Id          INTEGER PRIMARY KEY,
  TokenHash   BLOB    NOT NULL,
  UserId      INTEGER NOT NULL REFERENCES Users (Id),
  CreatedAt   TEXT    NOT NULL,
  LastSeenAt  TEXT    NOT NULL
) STRICT;
CREATE UNIQUE INDEX UX_Sessions_TokenHash ON Sessions (TokenHash);
CREATE INDEX IX_Sessions_UserId ON Sessions (UserId);

CREATE TABLE Categories (
  Id         INTEGER PRIMARY KEY,
  NameAr     TEXT    NOT NULL COLLATE BINARY,
  NameEn     TEXT    NOT NULL,
  NameEnKey  TEXT    NOT NULL,
  CreatedAt  TEXT    NOT NULL,
  UpdatedAt  TEXT    NOT NULL,
  Version    INTEGER NOT NULL DEFAULT 1
) STRICT;
CREATE UNIQUE INDEX UX_Categories_NameAr ON Categories (NameAr);
CREATE UNIQUE INDEX UX_Categories_NameEnKey ON Categories (NameEnKey);

CREATE TABLE Assets (
  Id               INTEGER PRIMARY KEY,
  Number           TEXT    NOT NULL,
  Name             TEXT    NOT NULL,
  CategoryId       INTEGER NOT NULL REFERENCES Categories (Id),
  Status           TEXT    NOT NULL CONSTRAINT CK_Assets_Status CHECK (Status IN ('GOOD', 'MAINT', 'OUT')),
  Lat              REAL    NOT NULL,
  Lng              REAL    NOT NULL,
  Notes            TEXT,
  ImageFile        TEXT,
  ImageType        TEXT,
  ImageBytes       INTEGER,
  RegisteredOn     TEXT    NOT NULL,
  Archived         INTEGER NOT NULL DEFAULT 0 CHECK (Archived IN (0, 1)),
  SearchKey        TEXT    NOT NULL,
  CreateRequestId  TEXT,
  CreatedAt        TEXT    NOT NULL,
  UpdatedAt        TEXT    NOT NULL,
  Version          INTEGER NOT NULL DEFAULT 1
) STRICT;
CREATE UNIQUE INDEX UX_Assets_Number ON Assets (Number);
CREATE UNIQUE INDEX UX_Assets_CreateRequestId ON Assets (CreateRequestId) WHERE CreateRequestId IS NOT NULL;
CREATE INDEX IX_Assets_CategoryId ON Assets (CategoryId);
CREATE INDEX IX_Assets_Archived_Category_Lat_Lng ON Assets (Archived, CategoryId, Lat, Lng);
CREATE INDEX IX_Assets_Archived_Status ON Assets (Archived, Status);
CREATE INDEX IX_Assets_Archived_RegisteredOn ON Assets (Archived, RegisteredOn);

CREATE TABLE Counters (
  Name   TEXT    PRIMARY KEY,
  Value  INTEGER NOT NULL
) STRICT;
INSERT INTO Counters (Name, Value) VALUES ('asset', 0);
`,
  },
];
