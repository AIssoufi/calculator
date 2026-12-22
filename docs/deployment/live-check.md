# Live check

The [Live check workflow](../../.github/workflows/live-check.yml) checks the production site on a schedule and on demand from the Actions tab. Its cron asks for a run every hour, at minute 17, but GitHub delays and drops scheduled runs, so runs come hours apart: from October to December 2026, 3 or 4 a day, about 7 hours apart and up to 26 hours apart. It is a periodic check: between its runs, the [uptime monitor](uptime-monitor.md) watches the site ([#81](https://github.com/AIssoufi/calculator/issues/81)).

It runs [`scripts/live-check/check-live-site.sh`](../../scripts/live-check/check-live-site.sh), which requests the site with curl and fails, with one line naming each failed check, unless:

- the page answers 200 and holds `<title>Calculatrice</title>`;
- the hashed `assets/index-*.js` and `assets/index-*.css` files that the page references answer 200;
- `/manifest.json` answers 200 with a JSON object;
- `/does-not-exist` answers 404;
- each of these answers sends the security headers of `_headers`: a Content-Security-Policy, a Permissions-Policy and HSTS with any value, `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`. The end-to-end tests check the other values against the file.

Its second step, `Check the production deployment`, covers what the site cannot show: after a failed deployment, the Worker keeps serving its previous version.

[`check-production-deployment.sh`](../../scripts/live-check/check-production-deployment.sh) reads the `Workers Builds: calculator` check run of the head of `master` through the GitHub API:

- it fails on the `failure` conclusion and on an answer it cannot read;
- it passes on a success, a build in progress, any other conclusion and a head without that check.

When a run fails, GitHub notifies the last person who changed the cron line. It also turns off a scheduled workflow after 60 days without activity in a public repository such as this one: turn the Live check back on from the Actions tab, or with `gh workflow enable live-check.yml`.

Both scripts need curl and jq only, and `pnpm test` runs their tests:

- `check-live-site.sh` checks any deployment, a preview included, and adds `https://` to a bare host; [its tests](../../scripts/live-check/check-live-site.spec.mjs) run against a fake site;
- `check-production-deployment.sh` takes a branch or a commit, and `GITHUB_TOKEN` is optional on this public repository; [its tests](../../scripts/live-check/check-production-deployment.spec.mjs) run against a fake GitHub API.

```bash
scripts/live-check/check-live-site.sh https://calculator.issoufi.fr
scripts/live-check/check-live-site.sh <preview>-calculator.<subdomain>.workers.dev
scripts/live-check/check-production-deployment.sh AIssoufi/calculator master
```
