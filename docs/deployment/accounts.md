# Accounts

The accounts of [decision 0017](../decisions/0017-accounts-with-better-auth-and-d1.md) run [Better Auth](https://www.better-auth.com/) in the Worker, on a D1 database, under `/api/auth/*` ([`worker/auth/`](../../worker/auth/createAuth.ts)). Better Auth 1.7 reads D1 itself, so no ORM sits between them. Sign-in goes through Google and GitHub only: Facebook was dropped for good (#258), and the e-mail link waits for a way to send e-mail.

## Databases

| Database             | Bound to                                                   |
| -------------------- | ---------------------------------------------------------- |
| `calculator`         | the production Worker, as `DB`                             |
| `calculator-preview` | every Worker Preview, as `DB`, in the `previews` block too |

The owner creates both once, `npx wrangler d1 create calculator` and `npx wrangler d1 create calculator-preview`, and their ids go into `wrangler.jsonc`: `database_id` and `preview_database_id` of the binding, and `database_id` of the `previews` block.

The tables are the SQL files of [`migrations/`](../../migrations/), which Wrangler applies in order and records in the table `d1_migrations`: never change a file once applied, add the next one. Workers Builds applies them before each deployment, through the two scripts of `package.json` that its commands run:

| Workers Builds command | Script                       | Runs                                                                          |
| ---------------------- | ---------------------------- | ----------------------------------------------------------------------------- |
| Deploy command         | `pnpm run deploy:production` | `wrangler d1 migrations apply DB --remote`, then `wrangler deploy`            |
| Preview command        | `pnpm run deploy:preview`    | `wrangler d1 migrations apply DB --remote --preview`, then `wrangler preview` |

A migration that fails stops the deployment, and the Worker keeps serving its previous version. Every preview shares `calculator-preview`, so the migrations of a branch apply to it as soon as the branch builds: keep them additive until the branch merges.

What the tables keep is what [the privacy page](../../confidentialite.html) promises, and no more: the name and the e-mail address of the user, the first name shown in the shared sessions, the settings once the user syncs them ([Settings](#settings)), for each session its token, its expiry and the service it was opened with, and the calculations and the notes of the history ([History](history.md)). The photo of the profile, the IP address and the browser of a session, and the tokens of Google and GitHub have columns, since Better Auth reads them, but a `CHECK` refuses any value in them, and the hooks of `createAuth` drop them before each write: a write that would keep one fails instead. [`worker/auth/schema.spec.ts`](../../worker/auth/schema.spec.ts) checks the schema against both; check it again before changing the privacy page, or after an upgrade of Better Auth. Deleting an account deletes its rows at once; the privacy page promises erasure within 30 days, which covers the 30 days of [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) of D1.

## Settings

The settings of an account live in the column `settings` of the table `user`, which [`migrations/0003_settings.sql`](../../migrations/0003_settings.sql) adds: `null` until the user turns « Synchroniser aussi les réglages » on, then a JSON object of 256 characters at most, which a `CHECK` enforces. Better Auth reads and writes it as an additional field: `POST /api/auth/update-user` with `{ settings }` changes it, `null` clearing it, and `GET /api/auth/get-session` gives it back with the user. The hook of `createAuth` keeps the known settings only, the effects, and leaves the column as it is for a value that does not read.

## Session and cookies

The session lives in the cookie `__Secure-better-auth.session_token`, `HttpOnly`, `Secure` and `SameSite=Lax`, on the origin of the app, for 7 days, renewed each day of use. The sign-in with a service adds the short-lived cookies of the OAuth exchange. A visitor who never signed in gets no cookie and sends no request to `/api/auth/*`: the app asks for the session only after a sign-in on the device ([decision 0015](../decisions/0015-host-the-app-and-its-server-on-one-cloudflare-worker.md#signed-in-state-without-a-request)). The answers of `/api/auth/*` carry `Cache-Control: no-store` and the security headers of the Worker, and a failure of Better Auth or of D1 gets a 503, as any request of the Worker.
