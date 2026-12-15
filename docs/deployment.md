# Deployment

One [Cloudflare Worker](https://developers.cloudflare.com/workers/), `calculator`, serves the app, its shared sessions and its API, the accounts and their history, at https://calculator.issoufi.fr ([decision 0015](decisions/0015-host-the-app-and-its-server-on-one-cloudflare-worker.md)). [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) builds it from GitHub:

- every push to `master` deploys the production Worker;
- every other branch, pull requests included, gets a [Worker Preview](https://developers.cloudflare.com/workers/previews/) at its own URL, `<branch>-calculator.<subdomain>.workers.dev`, with its own Durable Objects. Cloudflare comments the URL on the pull request, and posts the `Workers Builds: calculator` check run on each commit.

The Worker has served `calculator.issoufi.fr` since 2026-12-08, when the owner moved the domain from the Cloudflare Pages project of [decision 0006](decisions/0006-deploy-to-cloudflare-pages.md) ([Moving from Cloudflare Pages](#moving-from-cloudflare-pages)). That project still builds `master` into `build/`, with no domain, as the way back until it stops.

## The Worker

[`wrangler.jsonc`](../wrangler.jsonc) declares the Worker. Its static assets are the files of the app, which Cloudflare serves before its code:

- a path that matches a file gets it, with the headers of [`public/_headers`](../public/_headers): `/confidentialite`, the privacy policy, gets `confidentialite.html`, and `/confidentialite.html` redirects there;
- a path that matches no file gets the built `404.html` with a 404 status (`not_found_handling`), such as a chunk removed by a later deployment;
- only the paths of `run_worker_first` reach the code of the Worker: `/api/*`, `/session/*`, `/s/*`, `/` and `/compte`. A pattern matches the path alone, never the query.

The code of the Worker, in [`worker/`](../worker/index.ts), answers those paths:

- `/`, the page of the app, gets `index.html` with the cache of the page. For a shared link whose calculation reads, it carries the title of the [preview of that link](#the-preview-of-a-shared-link); any other visit gets the page of the static assets as it is, its 304 included;
- `/s/<id>`, the invitation to a shared session, and `/compte`, « Mon compte », routes of the app that have no file, get `index.html` with a 200 status and the cache of the page;
- `/api/auth/*`, the accounts, gets the answer of Better Auth ([Accounts](#accounts));
- `/api/history` and `/api/history/export`, the history of an account, get the changes of its history, receive those of a browser, and serve its CSV export ([History](#history));
- `/session/<id>`, where a browser opens the WebSocket of a shared session, goes to the Durable Object of that session ([The shared sessions](#the-shared-sessions)), whose answer goes as it is; a request that opens no WebSocket gets a 426 status, and one sent by a page of another site a 403 status. When the Durable Object cannot be reached, such as past a daily limit of the Workers Free plan, the Worker opens the WebSocket itself, only to tell the browser that the sessions are unavailable, and until when, then closes it: a browser reads nothing of a refused WebSocket but a failure;
- `/session/0000000000000000000000/status`, where the [uptime monitor](#uptime-monitor) asks whether the sessions run, reads the storage of the Durable Object of that session, made of zeros, and writes nothing: a 200 status when it answers, a 503 status when the object or its storage fails, such as past a daily limit of the Workers Free plan, and a 405 status to any method but `GET` and `HEAD`. Its answers have no body and no cache. No browser opens that session: its WebSocket gets the 404 page, so its object never holds one ([#286](https://github.com/AIssoufi/calculator/issues/286));
- any other of its paths, such as a session identifier that is not one of 128 bits or the status of another session, gets the 404 page of the static assets, as any other path under `/api/`;
- a request that fails, when the API or the database fail, gets a 503 status: a navigation gets [`503.html`](../503.html) at the address asked, so that « Réessayer » opens it again, and any other request the status alone.

Cloudflare applies `_headers` to the static assets only, never to a response of the code of the Worker. The Worker sets the same security headers on each response it produces, from [`worker/constants.ts`](../worker/constants.ts), which [`e2e/headers.spec.ts`](../e2e/headers.spec.ts) checks against `_headers`.

The solo calculator sends no request to the API, the sessions or the invitations: besides its page, `/`, which goes through the Worker for the preview of a shared link, it loads only static files, and a visitor who never signed in makes no request to `/api/*` ([decision 0015](decisions/0015-host-the-app-and-its-server-on-one-cloudflare-worker.md#signed-in-state-without-a-request)). Each visit of `/` counts as a request of the Worker, where the static files are free ([CALC-221](https://github.com/AIssoufi/calculator/issues/221)).

### The preview of a shared link

The apps that show a card for a link run no JavaScript, so the Worker writes the title of a shared link into the page it serves ([`worker/linkPreview/`](../worker/linkPreview/page.ts)). For `/?c=1250x12%25&n=TVA+facture+Dupont`:

- `og:title` and `twitter:title` give the calculation, `1 250 × 12 % = 150`, without the note;
- `og:url` names the link itself, written again as the app writes a link, since Facebook reads the tags of the page that `og:url` names;
- every other tag stays that of the site, the image, the description, the title of the page and the canonical link included, and so does every header, the Content-Security-Policy included.

A link without `c`, or whose calculation does not read, as the app reads it (too long, cut short, without a result), keeps the card of the site.

The preview keeps the image of the site: drawing the card of the calculation in the Worker costs more CPU than the 10 ms that the Workers Free plan gives a request, and the Worker stays on that plan ([CALC-219](https://github.com/AIssoufi/calculator/issues/219)).

## The shared sessions

Each shared session is one [Durable Object](https://developers.cloudflare.com/durable-objects/) of the class `CalculatorSession`, named by the identifier of its invitation link, 128 random bits in base64url ([decision 0016](decisions/0016-run-each-shared-session-in-a-durable-object.md)):

- [`wrangler.jsonc`](../wrangler.jsonc) binds the class as `SESSIONS`, and its migration `v1` creates it in `new_sqlite_classes`, the storage of the Workers Free plan. A deployed migration never changes: a new class, a rename or a deletion takes a new tag. The `previews` block declares the binding again, so that each preview gets Durable Objects of its own, deleted with it; without it, `SESSIONS` would not exist in the previews.
- The class, in [`worker/session/`](../worker/session/CalculatorSession.ts), uses the WebSocket Hibernation API: between two messages it sleeps, its connections stay open, and Cloudflare bills no duration. It answers `ping` with `pong` without waking up.
- It keeps the state of the calculator and the seats in its storage after each change, and the time of the last activity at most once a minute. One alarm frees a dropped seat after 60 seconds, closes the session after 30 minutes without a key, a cursor or a new participant, and forgets a closed session a day later.
- The browser and the session speak the protocol of [`src/features/session/`](../src/features/session/types.ts): a message that is not valid closes its connection with the code 1008.

On the Workers Free plan, the Durable Objects of an account allow 100,000 requests a day, where 20 incoming WebSocket messages count as one request and outgoing messages are free, and 100,000 rows written a day; past a limit, the operations of that kind fail until 00:00 UTC. The browsers then get a message of reason `unavailable` with that time: from the Worker when it cannot reach a session, and from a session when it cannot keep a change, which closes its connections and reads its storage again. Cloudflare offers no alert on these limits on the free plan ([#232](https://github.com/AIssoufi/calculator/issues/232)). The cursors cost the most: four participants who move their pointer all the time send at most 40 messages a second, 2 requests a second or 120 a minute, so nearly 14 hours of such a session a day; the 13,000 GB-s of duration a day would last twice as long. A key writes one row.

## The build

`pnpm build` runs `vite build`, which the [Cloudflare plugin of Vite](https://developers.cloudflare.com/workers/vite-plugin/) extends ([`vite.config.js`](../vite.config.js)):

- the app goes to `build/`: `index.html`, the two error pages, the privacy policy, the hashed files under `assets/`, and the files of `public/`;
- the Worker goes to `build-worker/`, apart from the files that a deployment serves, with the `wrangler.json` that `wrangler deploy` and `wrangler preview` read, through `.wrangler/deploy/config.json`;
- every page loads its files from the root of the site: the Worker answers an app route a folder deep, and an unknown path at any depth.

`pnpm start` and `pnpm preview` run the Worker locally in workerd, the runtime of Cloudflare, with the build as its static assets: the end-to-end tests run against `pnpm preview`, with the 404 page, the headers and the routes of the Worker.

Under `pnpm start`, the Worker sends the security headers but the Content-Security-Policy ([#243](https://github.com/AIssoufi/calculator/issues/243)): the dev server of Vite writes the preamble of React Refresh into the page as an inline script, which the policy would block, and React would never start. The Worker reads the mode of Vite, `development` there only: the build replaces it with `production`, so `pnpm preview`, the previews and the site send the whole policy, as [`e2e/headers.spec.ts`](../e2e/headers.spec.ts) checks, and [`e2e/dev-server.spec.ts`](../e2e/dev-server.spec.ts) checks that React starts on the page of the dev server.

Three kinds of files of the build matter to the Worker:

- [`public/_headers`](../public/_headers) is copied into `build/` and sets the cache and security headers of the static assets:
  - the hashed files under `/assets/` are cached for a year;
  - the page is revalidated on every visit, so a new deployment shows at once;
  - every response gets the security headers, as [`e2e/headers.spec.ts`](../e2e/headers.spec.ts) checks:
    - a Content-Security-Policy that loads only the files of the site, forbids any frame around the page and, with Trusted Types, keeps the scripts from writing strings into the page as HTML or code;
    - HSTS, which keeps the browsers on HTTPS for a year;
    - a Permissions-Policy that turns off the camera, the microphone and the geolocation;
    - `X-Content-Type-Options: nosniff`, which keeps the browsers from running a file of another type as a script or a stylesheet;
    - `Referrer-Policy: strict-origin-when-cross-origin`, which gives another site the origin of the page only, never the calculation and the note of a shared link.

    Cloudflare Pages added the last two to every response by itself, with `Access-Control-Allow-Origin: *`; the Worker sends only what `_headers` sets. The app loads every file from its own origin, which needs no `Access-Control-Allow-Origin`, so the Worker sends none ([#226](https://github.com/AIssoufi/calculator/issues/226)).
- [`404.html`](../404.html) and [`503.html`](../503.html) are the static error pages of the neon redesign, built by Vite next to `index.html`, with no script and one stylesheet, [`src/error-pages/error-pages.css`](../src/error-pages/error-pages.css), built from the tokens. They load their files from the root, since they answer at any depth, as [`e2e/not-found.spec.ts`](../e2e/not-found.spec.ts) and [`e2e/service-unavailable.spec.ts`](../e2e/service-unavailable.spec.ts) check. The static assets also serve them at `/404` and `/503`, and redirect `/404.html` and `/503.html` there.
- [`confidentialite.html`](../confidentialite.html) is the privacy policy, linked by the sign-in dialog: a static page built the same way, with no script and one stylesheet, [`src/privacy-page/privacy-page.css`](../src/privacy-page/privacy-page.css). The service worker caches neither it nor the error pages, which the app never shows.
- `sw.js`, the service worker that opens the app offline ([decision 0026](decisions/0026-open-the-app-offline-with-a-service-worker.md)), which the build writes at the root of `build/`, so that it controls every page of the site. Each deployment that changes a file of the app changes `sw.js`, which the browsers check on each visit: the visitors get the new deployment at their next visit, and the new worker replaces the cache of the previous one. Never delete `sw.js` from a deployment: the installed workers would keep answering from their caches. To remove the worker, deploy a `sw.js` that deletes the `calculator-precache-` caches and unregisters itself, and keep serving it.

## Workers Builds

The Worker is connected to the repository in the Cloudflare dashboard (Workers & Pages, `calculator`, Settings, Build), with these settings:

| Setting                     | Value                                                                                          |
| --------------------------- | ---------------------------------------------------------------------------------------------- |
| Git repository              | `AIssoufi/calculator`                                                                          |
| Production branch           | `master`                                                                                       |
| Build command               | `pnpm build`                                                                                   |
| Deploy command              | `pnpm run deploy:production`, which applies the migrations of D1 first ([Accounts](#accounts)) |
| Enable Preview Builds       | on                                                                                             |
| Preview command             | `pnpm run deploy:preview`, which applies the migrations of D1 first                            |
| Root directory              | `/`                                                                                            |
| Node.js and pnpm versions   | read from `.nvmrc` and from `packageManager` in `package.json`, through Corepack: no variable  |
| Build variables and secrets | none                                                                                           |

The build image installs the dependencies itself, with the pnpm version of `packageManager`. Wrangler is a development dependency of the project, so `npx wrangler` runs the version of the lockfile, which supports Worker Previews. `npx wrangler preview` refuses a configuration without a `previews` block, so `wrangler.jsonc` holds one, empty until the previews need a setting of their own.

A preview gets its own Durable Objects, but shares a D1 database with every Worker bound to the same `database_id`: the previews bind `calculator-preview` in the `previews` block of `wrangler.jsonc`, never the production database ([Accounts](#accounts)).

## Accounts

The accounts of [decision 0017](decisions/0017-accounts-with-better-auth-and-d1.md) run [Better Auth](https://www.better-auth.com/) in the Worker, on a D1 database, under `/api/auth/*` ([`worker/auth/`](../worker/auth/createAuth.ts)). Better Auth 1.7 reads D1 itself, so no ORM sits between them. Sign-in goes through Google and GitHub only: Facebook was dropped for good (#258), and the e-mail link waits for a way to send e-mail.

### Databases

| Database             | Bound to                                                   |
| -------------------- | ---------------------------------------------------------- |
| `calculator`         | the production Worker, as `DB`                             |
| `calculator-preview` | every Worker Preview, as `DB`, in the `previews` block too |

The owner creates both once, `npx wrangler d1 create calculator` and `npx wrangler d1 create calculator-preview`, and their ids go into `wrangler.jsonc`: `database_id` and `preview_database_id` of the binding, and `database_id` of the `previews` block.

The tables are the SQL files of [`migrations/`](../migrations/), which Wrangler applies in order and records in the table `d1_migrations`: never change a file once applied, add the next one. Workers Builds applies them before each deployment, through the two scripts of `package.json` that its commands run:

| Workers Builds command | Script                       | Runs                                                                          |
| ---------------------- | ---------------------------- | ----------------------------------------------------------------------------- |
| Deploy command         | `pnpm run deploy:production` | `wrangler d1 migrations apply DB --remote`, then `wrangler deploy`            |
| Preview command        | `pnpm run deploy:preview`    | `wrangler d1 migrations apply DB --remote --preview`, then `wrangler preview` |

A migration that fails stops the deployment, and the Worker keeps serving its previous version. Every preview shares `calculator-preview`, so the migrations of a branch apply to it as soon as the branch builds: keep them additive until the branch merges.

What the tables keep is what [the privacy page](../confidentialite.html) promises, and no more: the name and the e-mail address of the user, the first name shown in the shared sessions, the settings once the user syncs them ([Settings](#settings)), for each session its token, its expiry and the service it was opened with, and the calculations and the notes of the history ([History](#history)). The photo of the profile, the IP address and the browser of a session, and the tokens of Google and GitHub have columns, since Better Auth reads them, but a `CHECK` refuses any value in them, and the hooks of `createAuth` drop them before each write: a write that would keep one fails instead. [`worker/auth/schema.spec.ts`](../worker/auth/schema.spec.ts) checks the schema against both; check it again before changing the privacy page, or after an upgrade of Better Auth. Deleting an account deletes its rows at once; the privacy page promises erasure within 30 days, which covers the 30 days of [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) of D1.

### Settings

The settings of an account live in the column `settings` of the table `user`, which [`migrations/0003_settings.sql`](../migrations/0003_settings.sql) adds: `null` until the user turns « Synchroniser aussi les réglages » on, then a JSON object of 256 characters at most, which a `CHECK` enforces. Better Auth reads and writes it as an additional field: `POST /api/auth/update-user` with `{ settings }` changes it, `null` clearing it, and `GET /api/auth/get-session` gives it back with the user. The hook of `createAuth` keeps the known settings only, the effects, and leaves the column as it is for a value that does not read.

### History

The history of an account ([decision 0018](decisions/0018-sync-the-history-entry-by-entry.md)) lives in the table `history_entry` of [`migrations/0002_history.sql`](../migrations/0002_history.sql), one row per calculation of a user, or per deletion mark, under the key of the user and the identifier the browser made. The routes of [`worker/history/`](../worker/history/answer.ts) answer the user of the session cookie only, with `Cache-Control: no-store`, and a request without a session gets a 401 status:

| Route                               | Answer                                                                                                                                                                                                                                                            |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/history?since=<stamp>`    | The changes stamped after `since`, oldest first, the deletion marks included, and the stamp to send next time. Without a stamp, or with one older than 30 days, the whole history, marked `isFullHistory`, since the browser may have missed marks purged since   |
| `POST /api/history`                 | Receives `{ changes }`, at most 100 entries or marks in 1 MiB, sent as JSON, which no form of another site can send. A change that does not read, checked as the local storage checks its entries, is left out; the answer says how many were kept: `{ written }` |
| `GET /api/history/export?tz=<zone>` | The history as `historique-calculatrice.csv`, to save, since the Content-Security-Policy refuses a `blob:` download (R10)                                                                                                                                         |

The server stamps each change on reception, one millisecond after the last stamp of the user when its clock says less, so that the stamps of a user grow in the order the database writes them: a browser that asks for the changes since the last stamp it received misses none, whatever the clocks of the devices. A change replaces the whole entry, the date of its calculation kept: the last change received wins. **A change made offline and sent late therefore wins over a newer change made on another device meanwhile**, as decision 0018 accepts: nothing is lost, since the entry stays, with the note or the pin of the device that sent last. In the same way, a note or a pin received after a deletion brings the entry back. Each `POST` purges the deletion marks of the user stamped more than 30 days before, through an index of the marks alone, and deleting an account deletes its history at once.

The export writes one line per shown calculation, newest first: its date in the time zone the browser gives (`tz`, UTC without one), as `2026-12-09 14:32`, the calculation as the screen writes it, the result as « Copier » writes it, so that a spreadsheet reads it as a number (Q45), the note, and « oui » or « non » for the pin. The fields are separated by semicolons, for a spreadsheet set in French, the file starts with the byte order mark of UTF-8, and a calculation or a note that a spreadsheet would run as a formula, starting with `=`, `+`, `-` or `@`, gets an apostrophe before it; the result never does (#300). There is no column of the author: the initial alone means nothing outside the app.

#### Use of D1

Measured on a local D1 (`getPlatformProxy` of Wrangler), for a user with 500 entries; the session of Better Auth adds about 2 rows read to each request, and 1 row written once a day:

| Request                                  | Rows read           | Rows written                |
| ---------------------------------------- | ------------------- | --------------------------- |
| One change in a `POST`                   | 1                   | 2, or 3 for a deletion mark |
| The purge of a `POST`, no old mark       | 2                   | 0                           |
| `GET /api/history?since=` with n changes | 1 + n               | 0                           |
| The whole history, a first sync          | 1 per entry, plus 1 | 0                           |
| The export                               | 2 per entry         | 0                           |

A calculation made while signed in costs one `POST` and one `GET`: about 9 rows read and 2 written. The Workers Free plan allows 5 million rows read and 100,000 written a day: about 50,000 calculations a day for all users together, writes being the limit, and a first sync of a device with 500 entries reads about 500 rows. A row holds a few hundred bytes, so the 500 MB of a database of the Free plan keep about a million entries.

### Sign-in services

Each service sends the user back to a callback URL of the site, registered with it. Sign-in works on the production domain and on one fixed preview alias, the Worker Preview of the branch `accounts`; the other previews test the app signed out ([decision 0017](decisions/0017-accounts-with-better-auth-and-d1.md)).

| Service | App, in the account of the owner                                                  | Callback URLs                                                                                                                                |
| ------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Google  | one OAuth client « Calculatrice », Web application, scopes `openid email profile` | `https://calculator.issoufi.fr/api/auth/callback/google`<br>`https://accounts-calculator.issoufi-adam1.workers.dev/api/auth/callback/google` |
| GitHub  | OAuth app « Calculatrice »                                                        | `https://calculator.issoufi.fr/api/auth/callback/github`                                                                                     |
| GitHub  | OAuth app « Calculatrice (aperçu) »: a GitHub OAuth app takes one callback URL    | `https://accounts-calculator.issoufi-adam1.workers.dev/api/auth/callback/github`                                                             |

The Google client sits in the project `calculator-259323`, whose consent screen « Calculatrice » is external and in production, with `https://calculator.issoufi.fr/confidentialite` as its privacy policy: keep the privacy page at that path. It asks only for the basic scopes and shows no logo, so Google requires no verification.

To test sign-in on the alias, push the commit to test to the branch `accounts` (`git push --force origin HEAD:accounts`): its preview answers at `https://accounts-calculator.issoufi-adam1.workers.dev`.

### Secrets

The Worker reads five secrets, never written in the repository. A Worker Preview inherits none of the production Worker: the previews have their own, set once in the base configuration that each new preview copies.

| Secret                 | Value                                                                    |
| ---------------------- | ------------------------------------------------------------------------ |
| `BETTER_AUTH_SECRET`   | a long random value, `openssl rand -base64 32`, one per Worker           |
| `GOOGLE_CLIENT_ID`     | the id of the Google client                                              |
| `GOOGLE_CLIENT_SECRET` | its secret                                                               |
| `GITHUB_CLIENT_ID`     | the id of « Calculatrice », or of « Calculatrice (aperçu) » for previews |
| `GITHUB_CLIENT_SECRET` | its secret                                                               |

The ids of the clients are public, since each service shows its id in the address of its sign-in page, but they are secrets of the Worker all the same, set with the others: none of these names may become a variable of `wrangler.jsonc`, since Cloudflare refuses a name given both ways. [`worker/wranglerConfig.spec.ts`](../worker/wranglerConfig.spec.ts) checks it.

```bash
npx wrangler secret put BETTER_AUTH_SECRET                    # production
npx wrangler preview base-config secret put BETTER_AUTH_SECRET  # every new preview
```

A Worker without `BETTER_AUTH_SECRET` or without its database, such as a preview created before the base configuration, keeps the accounts off: it serves the app, and answers `/api/auth/*` with a 503. A service without its id or its secret is left out of Better Auth, which then refuses to sign in with it.

### Session and cookies

The session lives in the cookie `__Secure-better-auth.session_token`, `HttpOnly`, `Secure` and `SameSite=Lax`, on the origin of the app, for 7 days, renewed each day of use. The sign-in with a service adds the short-lived cookies of the OAuth exchange. A visitor who never signed in gets no cookie and sends no request to `/api/auth/*`: the app asks for the session only after a sign-in on the device ([decision 0015](decisions/0015-host-the-app-and-its-server-on-one-cloudflare-worker.md#signed-in-state-without-a-request)). The answers of `/api/auth/*` carry `Cache-Control: no-store` and the security headers of the Worker, and a failure of Better Auth or of D1 gets a 503, as any request of the Worker.

## Moving from Cloudflare Pages

The owner moved the site in this order, from the Cloudflare dashboard; production stayed on Pages until step 4, and every step can be undone. Steps 1 to 5 are done, and the Worker has served the production domain since 2026-12-08. Step 6 waits until 2027-01-05 at the earliest, and for the owner's agreement: until then, adding the domain back to the Pages project is the way back.

1. **Connect the Worker** (done, [#198](https://github.com/AIssoufi/calculator/issues/198)). Workers & Pages, Create, Import a repository: `AIssoufi/calculator`, Worker name `calculator`, with the settings of [Workers Builds](#workers-builds). Until the pull request that adds `wrangler.jsonc` is merged, a build of `master` deploys `build/` as a static site, with no Worker code: Wrangler writes a configuration of its own when it finds none (`build/wrangler.json`), and Pages keeps serving the production domain.
2. **Check the preview of the pull request** (done). The next push to its branch builds a preview, whose URL Cloudflare comments on the pull request: the end-to-end tests run against it (`E2E_BASE_URL=<preview URL> pnpm test:e2e`), and [`check-live-site.sh`](../scripts/live-check/check-live-site.sh) checks it from outside. The name of the check run that Workers Builds posts on the commit is the one that [`check-production-deployment.sh`](../scripts/live-check/check-production-deployment.sh) reads.
3. **Merge** (done on 2026-12-08, [#178](https://github.com/AIssoufi/calculator/pull/178)). Workers Builds deploys `master` to `calculator.<subdomain>.workers.dev`, and Pages deploys the same `build/` folder to the production domain, as before. `check-live-site.sh` checks the workers.dev URL, its security headers included: move the domain only once it passes.
4. **Move the domain** (done on 2026-12-08). In the Pages project, Custom domains: remove `calculator.issoufi.fr`, which also deletes its CNAME record. In the Worker `calculator`, Settings, Domains & Routes: add `calculator.issoufi.fr` as a custom domain, which writes its DNS record and its certificate. The site may answer with errors for a few minutes in between; on 2026-12-08, it answered 200 with the security headers of the Worker at once.
5. **Check production** (done on 2026-12-08: the Live check [run 48037807868](https://github.com/AIssoufi/calculator/actions/runs/48037807868) passed). Run the Live check from the Actions tab (`gh workflow run live-check.yml`), and open the site in a browser once.
6. **Stop Pages** (not before 2027-01-05, and only with the owner's agreement). In the Pages project, Settings, Builds: turn the automatic deployments off. Keep the project a few weeks as the way back, then delete it.

**Way back**, until step 6: remove the custom domain from the Worker, add it back to the Pages project, which still builds `master` into `build/`, and run the Live check. The Live check then reads a check run that the commits of `master` no longer get from Pages: revert its `CHECK_NAME` to `Cloudflare Pages` if Pages hosts the site for more than a few days.

## Live check

The [Live check workflow](../.github/workflows/live-check.yml) checks the production site on a schedule and on demand from the Actions tab. Its cron asks for a run every hour, at minute 17, but GitHub delays and drops scheduled runs, so runs come hours apart: from October to December 2026, 3 or 4 a day, about 7 hours apart and up to 26 hours apart. It is a periodic check: between its runs, the [uptime monitor](#uptime-monitor) watches the site ([#81](https://github.com/AIssoufi/calculator/issues/81)).

It runs [`scripts/live-check/check-live-site.sh`](../scripts/live-check/check-live-site.sh), which requests the site with curl and fails, with one line naming each failed check, unless:

- the page answers 200 and holds `<title>Calculatrice</title>`;
- the hashed `assets/index-*.js` and `assets/index-*.css` files that the page references answer 200;
- `/manifest.json` answers 200 with a JSON object;
- `/does-not-exist` answers 404;
- each of these answers sends the security headers of `_headers`: a Content-Security-Policy, a Permissions-Policy and HSTS with any value, `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`. The end-to-end tests check the other values against the file.

Its second step, `Check the production deployment`, covers what the site cannot show: after a failed deployment, the Worker keeps serving its previous version.

[`check-production-deployment.sh`](../scripts/live-check/check-production-deployment.sh) reads the `Workers Builds: calculator` check run of the head of `master` through the GitHub API:

- it fails on the `failure` conclusion and on an answer it cannot read;
- it passes on a success, a build in progress, any other conclusion and a head without that check.

When a run fails, GitHub notifies the last person who changed the cron line. It also turns off a scheduled workflow after 60 days without activity in a public repository such as this one: turn the Live check back on from the Actions tab, or with `gh workflow enable live-check.yml`.

Both scripts need curl and jq only, and `pnpm test` runs their tests:

- `check-live-site.sh` checks any deployment, a preview included, and adds `https://` to a bare host; [its tests](../scripts/live-check/check-live-site.spec.mjs) run against a fake site;
- `check-production-deployment.sh` takes a branch or a commit, and `GITHUB_TOKEN` is optional on this public repository; [its tests](../scripts/live-check/check-production-deployment.spec.mjs) run against a fake GitHub API.

```bash
scripts/live-check/check-live-site.sh https://calculator.issoufi.fr
scripts/live-check/check-live-site.sh <preview>-calculator.<subdomain>.workers.dev
scripts/live-check/check-production-deployment.sh AIssoufi/calculator master
```

## Uptime monitor

GitHub runs few of the scheduled live checks, so [Better Stack Uptime](https://betterstack.com/uptime), on its free plan, watches the site between them, with three monitors ([#81](https://github.com/AIssoufi/calculator/issues/81), [#286](https://github.com/AIssoufi/calculator/issues/286)):

| Monitor               | Request                                                                   | Up when        |
| --------------------- | ------------------------------------------------------------------------- | -------------- |
| Calculatrice accueil  | `GET https://calculator.issoufi.fr/`                                      | it answers 2xx |
| Calculatrice manifest | `GET https://calculator.issoufi.fr/manifest.json`                         | it answers 2xx |
| Calculatrice sessions | `GET https://calculator.issoufi.fr/session/0000000000000000000000/status` | it answers 200 |

- each one checks every 3 minutes, from Europe, North America, Asia and Australia;
- it checks the status code only: the live check reads the title, the headers and the JSON;
- the sessions monitor cannot request the WebSocket of a session: Better Stack has no WebSocket monitor on its free plan, a plain `GET` gets the 426 of the Worker, and the Worker answers 101 to a WebSocket even when the Durable Object fails, since it tells the browser inside the WebSocket. It asks the [status of the sessions](#the-worker) instead, which reaches the Durable Object of the session made of zeros: a 200 says that the sessions run, and any other status opens an incident, the 503 of a failed object or storage, or the 404 page if the route or `run_worker_first` lost it;
- each check of the sessions costs the Durable Objects one request and a few rows read, and writes nothing: 480 checks a day, under 2,000 requests even when the four regions ask at each one, of the 100,000 a day of the Workers Free plan;
- an incident e-mails the owner of the Better Stack account;
- the public status page, <https://issoufi-fr.betteruptime.com/>, shows the monitors and their history, next to the other site of the owner;
- the monitors live in the Better Stack account of the owner, not in this repository: a change of a path that they request, such as `manifest.json`, needs a change in its dashboard;
- the live check keeps the deeper checks: the hashed files of the page, the security headers, the 404 page and the deployment of `master`.
