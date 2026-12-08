# Deployment

[Cloudflare Pages](https://pages.cloudflare.com/) builds and hosts the app at https://calculator.issoufi.fr:

- every push to `master` deploys the production site;
- every other branch, pull requests included, gets a preview deployment with its own URL.

The Cloudflare Pages project uses these build settings:

| Setting                | Value                                                   |
| ---------------------- | ------------------------------------------------------- |
| Build command          | `pnpm build`                                            |
| Build output directory | `build`                                                 |
| Node.js version        | read from `.nvmrc` by the build image                   |
| Environment variables  | `PNPM_VERSION=12.14.0`, the version of `packageManager` |

The build image installs the dependencies with pnpm, since it finds `pnpm-lock.yaml`, but it reads the pnpm version from `PNPM_VERSION` only: update the variable whenever `packageManager` changes.

Three kinds of files make the build fit Cloudflare Pages:

- [`vite.config.js`](../vite.config.js) sets `base` to `./`: the built `index.html` loads its assets with relative paths, so the app works from the root of any domain, previews included. It builds the two error pages too, whose paths it writes from the root instead.
- [`public/_headers`](../public/_headers) is copied into `build/` and sets the cache and security headers:
  - the hashed files under `/assets/` are cached for a year;
  - the page is revalidated on every visit, so a new deployment shows at once;
  - every response gets the security headers, as [`e2e/headers.spec.ts`](../e2e/headers.spec.ts) checks:
    - a Content-Security-Policy that loads only the files of the site, forbids any frame around the page and, with Trusted Types, keeps the scripts from writing strings into the page as HTML or code;
    - HSTS, which keeps the browsers on HTTPS for a year;
    - a Permissions-Policy that turns off the camera, the microphone and the geolocation.
- [`404.html`](../404.html) and [`503.html`](../503.html) are the static error pages of the neon redesign, built by Vite next to `index.html`, with no script and one stylesheet, [`src/error-pages/error-pages.css`](../src/error-pages/error-pages.css), built from the tokens:
  - `404.html` is the page of every path that matches no file of the build, such as a chunk removed by a later deployment. Pages serves it with a 404 status; without it, Pages would answer such paths with `index.html` and a 200;
  - `503.html` is the page of a service unavailable, which the Worker will serve with a 503 status when the API or the database fail on a navigation ([0015](decisions/0015-host-the-app-and-its-server-on-one-cloudflare-worker.md)). Until then, Pages serves it at `/503`;
  - both load their files from the root, since they answer at any depth, as [`e2e/not-found.spec.ts`](../e2e/not-found.spec.ts) and [`e2e/service-unavailable.spec.ts`](../e2e/service-unavailable.spec.ts) check.

The build also writes `sw.js`, the service worker that opens the app offline ([decision 0026](decisions/0026-open-the-app-offline-with-a-service-worker.md)), at the root of `build/`, so that it controls every page of the site. Each deployment that changes a file of the app changes `sw.js`, which the browsers check on each visit: the visitors get the new deployment at their next visit, as before, and the new worker replaces the cache of the previous one. Never delete `sw.js` from a deployment: the installed workers would keep answering from their caches. To remove the worker, deploy a `sw.js` that deletes the `calculator-precache-` caches and unregisters itself, and keep serving it.

The [Live check workflow](../.github/workflows/live-check.yml) checks the production site on a schedule and on demand from the Actions tab. Its cron asks for a run every hour, at minute 17, but GitHub delays and drops scheduled runs, so runs come hours apart: from October to December 2026, 3 or 4 a day, about 7 hours apart and up to 26 hours apart. It is a periodic check, not continuous monitoring ([#81](https://github.com/AIssoufi/calculator/issues/81)).

It runs [`scripts/live-check/check-live-site.sh`](../scripts/live-check/check-live-site.sh), which requests the site with curl and fails, with one line naming each failed check, unless:

- the page answers 200, holds `<title>Calculatrice</title>` and sends a Content-Security-Policy header;
- the hashed `assets/index-*.js` and `assets/index-*.css` files that the page references answer 200;
- `/manifest.json` answers 200 with a JSON object;
- `/does-not-exist` answers 404.

Its second step, `Check the production deployment`, covers what the site cannot show: after a failed deployment, Pages keeps serving the previous build.

[`check-production-deployment.sh`](../scripts/live-check/check-production-deployment.sh) reads the `Cloudflare Pages` check run of the head of `master` through the GitHub API:

- it fails on the `failure` conclusion and on an answer it cannot read;
- it passes on a success, a build in progress, any other conclusion and a head without that check.

When a run fails, GitHub notifies the last person who changed the cron line. It also turns off a scheduled workflow after 60 days without activity in a public repository such as this one: turn the Live check back on from the Actions tab, or with `gh workflow enable live-check.yml`.

Both scripts need curl and jq only, and `pnpm test` runs their tests:

- `check-live-site.sh` checks any deployment, a preview included, and adds `https://` to a bare host; [its tests](../scripts/live-check/check-live-site.spec.mjs) run against a fake site;
- `check-production-deployment.sh` takes a branch or a commit, and `GITHUB_TOKEN` is optional on this public repository; [its tests](../scripts/live-check/check-production-deployment.spec.mjs) run against a fake GitHub API.

```bash
scripts/live-check/check-live-site.sh https://calculator.issoufi.fr
scripts/live-check/check-live-site.sh <preview>.calculator-1x0.pages.dev
scripts/live-check/check-production-deployment.sh AIssoufi/calculator master
```
