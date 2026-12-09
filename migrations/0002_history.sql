-- The history of the accounts (decision 0018): one row for each calculation of a user, with the
-- fields of the local history, or the deletion mark of a deleted one, which keeps only its
-- identifier and its dates. The browser makes the identifier (`crypto.randomUUID()`), so the key
-- holds the user too: two accounts never share a row.
--
-- The Worker stamps "updatedAt" itself, in milliseconds since the epoch, each one later than every
-- other stamp of the user (worker/history/database.ts): a browser asks for the changes made since
-- the last stamp it received, and misses none. The calculation keeps its terms as JSON, as the local
-- storage does, and its author, from a shared session, as JSON too.
--
-- Wrangler applies the migrations in order and records them in d1_migrations: never change this
-- file once applied, add the next one instead (docs/deployment.md, « Accounts »).

create table "history_entry" (
  "userId" text not null references "user" ("id") on delete cascade,
  "id" text not null,
  "expression" text not null,
  "result" text not null,
  "resultFullValue" text,
  "isResultRounded" integer,
  "author" text,
  "note" text not null,
  "pinned" integer not null,
  "createdAt" integer not null,
  "updatedAt" integer not null,
  "deletedAt" integer,
  primary key ("userId", "id")
) without rowid;

-- The changes of a user since a stamp, and the last stamp of a user.
create index "history_entry_userId_updatedAt_idx" on "history_entry" ("userId", "updatedAt");

-- The deletion marks of a user, which the Worker purges 30 days after their stamp: the purge reads
-- the old marks only, never the whole history.
create index "history_entry_marks_idx" on "history_entry" ("userId", "updatedAt")
  where "deletedAt" is not null;
