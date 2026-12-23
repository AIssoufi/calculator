# 0017. Accounts with Better Auth and D1, social sign-in first

- Date: 2026-12-06
- Status: Accepted; implemented by the pull request of #116: the Worker, the D1 schema, sign-in, « Mon compte » and the privacy page; the `settings` column and its sync by the last pull request of #117, the switch off until the user turns it on, as the privacy page says
- Revised: 2026-12-06, after the gap report of the redesign: the texts of the privacy page and nothing kept beyond them, no Facebook button before its review, and the `settings` column; 2026-12-08, at the implementation: no Drizzle (CALC-241); 2026-12-09: Facebook dropped for good (#258)

## Context

An account keeps the history, the notes and the pinned calculations across devices. The design asks for sign-in without a password: Google, Facebook, GitHub, or a link sent by e-mail. Sending e-mail from Cloudflare requires the Workers Paid plan.

## Decision

- [Better Auth](https://www.better-auth.com/) runs in the Worker of [0015](0015-host-the-app-and-its-server-on-one-cloudflare-worker.md), under `/api/auth`, with a D1 database. Better Auth 1.7 takes the D1 binding itself, so the Worker passes `env.DB` and no ORM sits in between: Drizzle, which the first version of this decision planned for lack of a D1 adapter, is not used (CALC-241). The tables are those that the migration generator of Better Auth writes for SQLite, kept in `migrations/0001_accounts.sql` and applied with `wrangler d1 migrations apply`.
- Sign-in goes through Google and GitHub. Facebook, first hidden until Facebook accepted the app review, was dropped for good (#258): the app and the privacy page name Google and GitHub only. The e-mail link ships when the owner chooses how to send e-mail (the Workers Paid plan or another provider); until then, the e-mail part of the sign-in screen is hidden.
- The session cookie is `HttpOnly`, `Secure` and `SameSite=Lax`, on the same origin as the app.
- Better Auth is configured to keep only what the privacy page promises: the name and the e-mail address, the first name shown in the sessions (`displayName`), and for each session the service it was opened with (`provider`, for « connecté avec Google »). The profile image is not stored (the app shows the initial, which keeps `img-src 'self'` in the Content-Security-Policy), and neither are the IP address, the user agent nor the tokens of Google and GitHub: hooks drop them before each write, and a `CHECK` of the schema refuses any value in their columns, which `worker/auth/schema.spec.ts` checks. The cookies are the ones Better Auth needs for the session and the OAuth exchange, set only at sign-in; the privacy page says so.
- The app asks the Worker for the session only when the browser signed in before (the flag of [0015](0015-host-the-app-and-its-server-on-one-cloudflare-worker.md#signed-in-state-without-a-request)): a visitor sends no request to `/api`. The sign-in dialog, the account menu, « Mon compte » (`/compte`) and the client of the Worker load with `import()`, out of the main script. The privacy policy is a static page without script, `confidentialite.html`, served at `/confidentialite`.
- With the sync of the settings (#117), the user table gets a `settings` JSON column (the effects setting), synced last write wins when « Synchroniser aussi les réglages » is on.
- Deleting an account deletes its rows at once, its sessions and its link to Google or GitHub with it; the privacy page promises erasure within 30 days, which covers the D1 backups. « Mon compte » asks to type SUPPRIMER first (CALC-242).
- OAuth sign-in is tested on the production domain and on one fixed preview alias registered with each provider; other previews test the rest of the app signed out.

## Alternatives considered

- A hosted auth service: one more vendor holding the users, and pricing out of the owner's hands.
- Passwords: the design has none, and they bring resets, leaks and rate limits.

## Consequences

- The owner creates the Google and GitHub apps and their callback URLs (production and the fixed preview alias).
- The privacy page is checked against the installed Better Auth schema before it goes live.
- The `<form>` elements submit with `fetch`, since the Content-Security-Policy keeps `form-action 'none'`.
