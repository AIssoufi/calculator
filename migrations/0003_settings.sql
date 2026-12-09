-- The settings of an account (decisions 0017 and 0018): the setting of the effects, which the
-- browsers of the user share once « Synchroniser aussi les réglages » is on, the last write
-- winning. The privacy page keeps them on the servers only when the user turns the sync on, so an
-- empty column means the sync is off. The Worker writes a JSON object of the known settings alone
-- (worker/auth/utils.ts), which the CHECK holds to an object of at most 256 characters.
--
-- Wrangler applies the migrations in order and records them in d1_migrations: never change this
-- file once applied, add the next one instead (docs/deployment.md, « Accounts »).

alter table "user" add column "settings" text check (
  "settings" is null
  or (json_valid("settings") and json_type("settings") = 'object' and length("settings") <= 256)
);
