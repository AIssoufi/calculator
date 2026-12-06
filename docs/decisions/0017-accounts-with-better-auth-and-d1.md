# 0017. Accounts with Better Auth and D1, social sign-in first

- Date: 2026-12-06
- Status: Accepted
- Revised: 2026-12-06, after the gap report of the redesign (Q2, Q11, Q18, R13)

## Context

An account keeps the history, the notes and the pinned calculations across devices. The design asks for sign-in without a password: Google, Facebook, GitHub, or a link sent by e-mail. Sending e-mail from Cloudflare requires the Workers Paid plan.

## Decision

- [Better Auth](https://www.better-auth.com/) runs in the Worker of [0015](0015-host-the-app-and-its-server-on-one-cloudflare-worker.md), with a D1 database through Drizzle, since Better Auth has no direct D1 adapter.
- Google and GitHub sign-in ship first. The Facebook button stays hidden until Facebook accepts the app review. The e-mail link ships when the owner chooses how to send e-mail (the Workers Paid plan or another provider); until then, the e-mail part of the sign-in screen is hidden.
- The session cookie is `HttpOnly`, `Secure` and `SameSite=Lax`, on the same origin as the app.
- Better Auth is configured to keep only what the privacy page promises: the name and the e-mail address. The profile image is not stored (the app shows the initial, which keeps `img-src 'self'` in the Content-Security-Policy), and the IP address and user agent are not stored with sessions. The cookies are the ones Better Auth needs for the session and the OAuth exchange, set only at sign-in; the privacy page says so.
- The user table has a `settings` JSON column (the effects setting), synced last write wins when « Synchroniser aussi les réglages » is on.
- Deleting an account deletes its rows at once; the privacy page promises erasure within 30 days, which covers the D1 backups.
- OAuth sign-in is tested on the production domain and on one fixed preview alias registered with each provider; other previews test the rest of the app signed out.

## Alternatives considered

- A hosted auth service: one more vendor holding the users, and pricing out of the owner's hands.
- Passwords: the design has none, and they bring resets, leaks and rate limits.

## Consequences

- Facebook reviews the app before opening sign-in to the public; the owner creates the Google, GitHub and Facebook apps and their callback URLs (production and the fixed preview alias).
- The privacy page is checked against the installed Better Auth schema before it goes live.
- The `<form>` elements submit with `fetch`, since the Content-Security-Policy keeps `form-action 'none'`.
