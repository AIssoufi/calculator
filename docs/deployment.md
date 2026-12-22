# Deployment

One Cloudflare Worker, `calculator`, serves the app, its shared sessions and its API at https://calculator.issoufi.fr. A push deploys a preview, and a merge into `master` deploys production. Each file answers one question: read the one you need.

| File                                                           | Read it when                                                                                                    |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| [Deployment with Workers Builds](deployment/workers-builds.md) | You want to know how a push reaches production or a preview, or change a setting of the build in Cloudflare     |
| [The Worker](deployment/worker.md)                             | You add or change a path that the Worker answers, its error pages, or the title of the preview of a shared link |
| [The shared sessions](deployment/shared-sessions.md)           | You change the Durable Object of the sessions, or look for its limits on the free plan                          |
| [The build and its headers](deployment/build-and-headers.md)   | You change what `pnpm build` writes, a security or cache header, a static page or the service worker            |

## Accounts

| File                                                  | Read it when                                                                                             |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| [Accounts](deployment/accounts.md)                    | You add a migration, change what the database keeps, the synced settings, or the session and its cookies |
| [History](deployment/history.md)                      | You change the routes, the sync or the CSV export of the history, or look for its use of D1              |
| [Sign-in services and secrets](deployment/sign-in.md) | You set up or test the sign-in with Google or GitHub, or add a secret of the Worker                      |

## Watching the site

| File                                                            | Read it when                                                                  |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| [Live check](deployment/live-check.md)                          | The Live check fails or is turned off, or you check a deployment from outside |
| [Uptime monitor](deployment/uptime-monitor.md)                  | Better Stack reports an incident, or you change a path that it requests       |
| [Moving from Cloudflare Pages](deployment/moving-from-pages.md) | You need the way back to Pages, or the date when the Pages project stops      |
