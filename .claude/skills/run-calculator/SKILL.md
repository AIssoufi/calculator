---
name: run-calculator
description: Installs, starts, signs in to, tests and stops the calculator, on a developer machine or in the cloud. Use before running, building, testing or taking a screenshot of the calculator, before you open one of its signed-in screens, and when its install, its dev server or its tests fail.
---

# Run the calculator

Paste the commands at the root of the checkout or worktree. Each block stands alone, but for the variable `PORT`: set it again in a new shell.

## 1. Tools

- **Node.js 26** (`.nvmrc`). `pnpm install` refuses an older one.
- **pnpm 12**. It switches by itself to the exact version that `package.json` pins.
- `curl`, `openssl` and `lsof`, which macOS and most Linux systems have.

When `node -v` does not say `v26`, select it with [nvm](https://github.com/nvm-sh/nvm), at the start of **each** new shell, so before each command of an agent whose shell does not last:

```bash
. "${NVM_DIR:-$HOME/.nvm}/nvm.sh" && { nvm use || nvm install; } && node -v
```

Without nvm, put the `bin` folder of any Node.js 26 first in `PATH`. When `pnpm` is missing, `npm install --global pnpm@12` adds it to the Node.js in use: Node.js 26 comes without corepack.

## 2. Install

```bash
pnpm install --frozen-lockfile              # the dependencies and the git hooks
pnpm exec playwright install chromium       # once per machine and Playwright version, for the end-to-end tests
```

This is enough to run the app signed out, and every test. Go to section 4, unless you need an account.

## 3. Accounts: variables and local database

Only a signed-in screen needs this. The Worker reads its variables from `.dev.vars`, at the root, which git ignores. Never commit it, print it or copy a deployed secret into it.

| Variable                                   | Where it comes from                                                  |
| ------------------------------------------ | -------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`                       | Any random value: the command below makes one                        |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Optional: a GitHub OAuth app of your own, to try the real sign-in    |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional: a Google OAuth client of your own, to try the real sign-in |

```bash
[ -e .dev.vars ] || printf 'BETTER_AUTH_SECRET=%s\n' "$(openssl rand -base64 32)" > .dev.vars
pnpm db:migrate:local                       # creates or updates the local D1 database, in .wrangler/
```

Start the app after this step, or restart it: a running server keeps its old variables. For the callback URL of a real sign-in, read `docs/development/local-accounts.md`.

## 4. Start

The default port is 5173. Take another free one when several checkouts run at once. `--strictPort` fails on a taken port, instead of moving to the next one without a word.

```bash
PORT=5173
lsof -nP -iTCP:$PORT -sTCP:LISTEN           # prints nothing when the port is free
nohup pnpm start --port $PORT --strictPort > "${TMPDIR:-/tmp}/calculator-$PORT.log" 2>&1 &
```

It is ready, app and Worker, when this prints `ready`, a few seconds later:

```bash
PORT=5173
curl --silent --fail --output /dev/null --retry 30 --retry-delay 1 --retry-all-errors http://localhost:$PORT/ && echo ready
```

Open `http://localhost:<port>/`: `2 + 3 × 4 =` gives `20`. The page follows the language of the browser: French texts, which the rest of this skill names, need a browser in French. `playwright-cli` opens one in English; give it a French one with `open --config=<file>`, whose file holds `{"browser":{"contextOptions":{"locale":"fr-FR"}}}`.

## 5. Sign in with a test account

With section 3 done and the app started, this adds a user to the local database, with a session of 7 days, and prints one line of JavaScript:

```bash
node --input-type=module <<'SCRIPT'
import { execFileSync } from 'node:child_process';
import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

const secret = readFileSync('.dev.vars', 'utf8').match(/^BETTER_AUTH_SECRET=(.+)$/m)[1];
const userId = randomUUID();
const token = randomBytes(24).toString('hex');
const now = new Date().toISOString();
const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
const sql = `
  insert into user (id, name, email, emailVerified, createdAt, updatedAt, displayName)
  values ('${userId}', 'Test User', '${userId}@example.com', 1, '${now}', '${now}', 'Test');
  insert into session (id, expiresAt, token, createdAt, updatedAt, userId, provider)
  values ('${randomUUID()}', '${expiresAt}', '${token}', '${now}', '${now}', '${userId}', 'github');`;

execFileSync('pnpm', ['exec', 'wrangler', 'd1', 'execute', 'DB', '--local', '--command', sql]);

const signature = createHmac('sha256', secret).update(token).digest('base64');
const cookie = encodeURIComponent(`${token}.${signature}`);

console.log(
  `document.cookie = 'better-auth.session_token=${cookie}; path=/'; ` +
    `localStorage.setItem('calculator.signedIn', '1'); location.reload();`
);
SCRIPT
```

Run that line in the page: in the console of the browser, or with the `eval` of a headless one (`playwright-cli eval "() => { <line> }"`). The header then shows the avatar « Compte de Test User ». Each run makes a new user, so two browsers can hold two accounts. The end-to-end tests need none of this: `signInAsMockupUser` of `e2e/utils.ts` answers for the Worker.

## 6. Tests and checks

One unit test file, then one end-to-end test, which builds the app and serves it by itself on `E2E_PORT`:

```bash
pnpm vitest run src/features/calculator/engine.spec.ts
E2E_PORT=4273 pnpm exec playwright test e2e/smoke.spec.ts --project=chromium -g 'computes with the keyboard'
```

For a change, run only what it touches. Read `docs/development/checks.md` for those commands, `unit-tests.md` or `end-to-end-tests.md` next to it before you write a test, and `ci.md` when a CI job fails.

The CI runs all of this on each pull request, the end-to-end tests in three shards:

```bash
pnpm install --frozen-lockfile && pnpm audit --audit-level=moderate
pnpm lint && pnpm format:check && pnpm typecheck
pnpm build && pnpm check:budget
pnpm test
E2E_DEV_SERVER=1 pnpm test:e2e              # several minutes: leave it to the CI
```

It also checks the commit messages and the title of the pull request.

## 7. Stop

Stop the server you started, by its port, never every `node` or `vite`: another checkout may run its own.

```bash
PORT=5173
kill $(lsof -t -nP -iTCP:$PORT -sTCP:LISTEN)
```

To start again from an empty database, stop the server, delete `.wrangler/state/`, then run `pnpm db:migrate:local`.

## 8. Known failures

| What you see                                                                      | Why, and what to do                                                                                                           |
| --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `ERR_PNPM_UNSUPPORTED_ENGINE`                                                     | Node.js is older than 26: section 1                                                                                           |
| `http://127.0.0.1:<port>` refuses the connection while `http://localhost` answers | Vite may listen on IPv6 only: use `localhost`                                                                                 |
| `Port … is already in use`                                                        | `--strictPort` did its job: choose another port, or another `E2E_PORT` for the end-to-end tests                               |
| `/api/auth/*` answers 503                                                         | No `BETTER_AUTH_SECRET`, or no table in the local database: section 3, then restart the server                                |
| `no such table: user` in section 5                                                | The local database has no tables: `pnpm db:migrate:local`                                                                     |
| Still signed out after section 5                                                  | The secret changed after the server started, or the page has another host or port than the cookie: restart, then run it again |
| `Executable doesn't exist` from Playwright                                        | Its Chromium is missing: section 2                                                                                            |
| `pnpm preview` shows the previous build                                           | The service worker serves its cache once more: reload the page                                                                |
| A passing Vitest run hides its console output                                     | Add `--reporter=default`                                                                                                      |
