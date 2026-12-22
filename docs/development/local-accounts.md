# Accounts on a local Worker

The accounts of [decision 0017](../decisions/0017-accounts-with-better-auth-and-d1.md) need a D1 database and secrets, which a fresh checkout has not: `pnpm start` and `pnpm preview` then serve the app signed out, and the Worker answers `/api/auth/*` with a 503. To sign in locally:

```bash
pnpm db:migrate:local  # creates the tables of migrations/ in the local D1 database, under .wrangler/
```

and write the secrets in `.dev.vars`, at the root, which git ignores: `BETTER_AUTH_SECRET` (any long random value, `openssl rand -base64 32`), and the client of a sign-in service that accepts `http://localhost:5173/api/auth/callback/<service>` as its callback URL, such as a GitHub OAuth app of your own (`GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`). `pnpm build` copies `.dev.vars` into `build-worker/`, where `pnpm preview` reads it: build again after changing it. To see the signed-in screens without a sign-in service, sign in with a test account: [`run-calculator`](../../.claude/skills/run-calculator/SKILL.md#5-sign-in-with-a-test-account), the skill that also installs, starts and stops the app, holds the command. The tests need none of this: those of the Worker run Better Auth on a `node:sqlite` database in memory, with a fake GitHub, and the end-to-end tests answer the routes of the accounts in the browser.
