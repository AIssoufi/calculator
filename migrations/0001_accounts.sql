-- The accounts of decision 0017: the tables of Better Auth 1.7, as its migration generator writes
-- them for SQLite, with the first name shown in the shared sessions (`displayName`) and the service
-- each session was opened with (`provider`).
--
-- The privacy page promises the name and the e-mail address only (R13, Q2 of REPONSES.md): no
-- photo, no IP address, no browser, no token of Google or GitHub. Better Auth reads those columns,
-- so they stay, but each CHECK refuses any value in them: a write that would keep one fails instead
-- of keeping it. worker/auth/schema.spec.ts checks this file against both.
--
-- Wrangler applies the migrations in order and records them in d1_migrations: never change this
-- file once applied, add the next one instead (docs/deployment.md, « Accounts »).

create table "user" (
  "id" text not null primary key,
  "name" text not null,
  "email" text not null unique,
  "emailVerified" integer not null,
  "image" text check ("image" is null),
  "createdAt" date not null,
  "updatedAt" date not null,
  "displayName" text
);

create table "session" (
  "id" text not null primary key,
  "expiresAt" date not null,
  "token" text not null unique,
  "createdAt" date not null,
  "updatedAt" date not null,
  "ipAddress" text check ("ipAddress" is null),
  "userAgent" text check ("userAgent" is null),
  "userId" text not null references "user" ("id") on delete cascade,
  "provider" text
);

create table "account" (
  "id" text not null primary key,
  "accountId" text not null,
  "providerId" text not null,
  "userId" text not null references "user" ("id") on delete cascade,
  "accessToken" text check ("accessToken" is null),
  "refreshToken" text check ("refreshToken" is null),
  "idToken" text check ("idToken" is null),
  "accessTokenExpiresAt" date check ("accessTokenExpiresAt" is null),
  "refreshTokenExpiresAt" date check ("refreshTokenExpiresAt" is null),
  "scope" text check ("scope" is null),
  "password" text check ("password" is null),
  "createdAt" date not null,
  "updatedAt" date not null
);

create table "verification" (
  "id" text not null primary key,
  "identifier" text not null,
  "value" text not null,
  "expiresAt" date not null,
  "createdAt" date not null,
  "updatedAt" date not null
);

create index "session_userId_idx" on "session" ("userId");

create index "account_userId_idx" on "account" ("userId");

create index "verification_identifier_idx" on "verification" ("identifier");
