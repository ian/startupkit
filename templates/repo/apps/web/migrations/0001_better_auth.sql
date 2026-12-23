-- better-auth schema for SQLite/D1 (user/session/account/verification).
-- Mirrors what better-auth's own migrator generates (string->text,
-- boolean->integer, date->date, ids->text).

CREATE TABLE user (
  id text PRIMARY KEY NOT NULL,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  emailVerified integer NOT NULL DEFAULT 0,
  image text,
  createdAt date NOT NULL,
  updatedAt date NOT NULL
);

CREATE TABLE session (
  id text PRIMARY KEY NOT NULL,
  expiresAt date NOT NULL,
  token text NOT NULL UNIQUE,
  createdAt date NOT NULL,
  updatedAt date NOT NULL,
  ipAddress text,
  userAgent text,
  userId text NOT NULL REFERENCES user (id) ON DELETE CASCADE
);
CREATE INDEX idx_session_userId ON session (userId);

CREATE TABLE account (
  id text PRIMARY KEY NOT NULL,
  accountId text NOT NULL,
  providerId text NOT NULL,
  userId text NOT NULL REFERENCES user (id) ON DELETE CASCADE,
  accessToken text,
  refreshToken text,
  idToken text,
  accessTokenExpiresAt date,
  refreshTokenExpiresAt date,
  scope text,
  password text,
  createdAt date NOT NULL,
  updatedAt date NOT NULL
);
CREATE INDEX idx_account_userId ON account (userId);

CREATE TABLE verification (
  id text PRIMARY KEY NOT NULL,
  identifier text NOT NULL,
  value text NOT NULL,
  expiresAt date NOT NULL,
  createdAt date NOT NULL,
  updatedAt date NOT NULL
);
CREATE INDEX idx_verification_identifier ON verification (identifier);
