# Deployment with Workers Builds

One [Cloudflare Worker](https://developers.cloudflare.com/workers/), `calculator`, serves the app, its shared sessions and its API, the accounts and their history, at https://calculator.issoufi.fr ([decision 0015](../decisions/0015-host-the-app-and-its-server-on-one-cloudflare-worker.md)). [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) builds it from GitHub:

- every push to `master` deploys the production Worker;
- every other branch, pull requests included, gets a [Worker Preview](https://developers.cloudflare.com/workers/previews/) at its own URL, `<branch>-calculator.<subdomain>.workers.dev`, with its own Durable Objects. Cloudflare comments the URL on the pull request, and posts the `Workers Builds: calculator` check run on each commit.

The Worker has served `calculator.issoufi.fr` since 2026-12-08, when the owner moved the domain from the Cloudflare Pages project of [decision 0006](../decisions/0006-deploy-to-cloudflare-pages.md) ([Moving from Cloudflare Pages](moving-from-pages.md)). That project still builds `master` into `build/`, with no domain, as the way back until it stops.

## Workers Builds

The Worker is connected to the repository in the Cloudflare dashboard (Workers & Pages, `calculator`, Settings, Build), with these settings:

| Setting                     | Value                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------------------ |
| Git repository              | `AIssoufi/calculator`                                                                            |
| Production branch           | `master`                                                                                         |
| Build command               | `pnpm build`                                                                                     |
| Deploy command              | `pnpm run deploy:production`, which applies the migrations of D1 first ([Accounts](accounts.md)) |
| Enable Preview Builds       | on                                                                                               |
| Preview command             | `pnpm run deploy:preview`, which applies the migrations of D1 first                              |
| Root directory              | `/`                                                                                              |
| Node.js and pnpm versions   | read from `.nvmrc` and from `packageManager` in `package.json`, through Corepack: no variable    |
| Build variables and secrets | none                                                                                             |

The build image installs the dependencies itself, with the pnpm version of `packageManager`. Wrangler is a development dependency of the project, so `npx wrangler` runs the version of the lockfile, which supports Worker Previews. `npx wrangler preview` refuses a configuration without a `previews` block, so `wrangler.jsonc` holds one, empty until the previews need a setting of their own.

A preview gets its own Durable Objects, but shares a D1 database with every Worker bound to the same `database_id`: the previews bind `calculator-preview` in the `previews` block of `wrangler.jsonc`, never the production database ([Accounts](accounts.md)).
