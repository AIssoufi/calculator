# 0015. Host the app and its server on one Cloudflare Worker

- Date: 2026-12-06
- Status: Accepted; the Worker has served `calculator.issoufi.fr` since 2026-12-08; the Worker, its static assets, its routes, its security headers, its 503 page and its previews are implemented by the pull request of #114, the Durable Objects of the sessions by the pull request of #115, the API and the D1 databases come with the accounts (#116)
- Revised: 2026-12-06, after the gap report of the redesign: what the move from Pages to the Worker changes for the headers, the 404 page and the previews, and no request for a visitor who never signed in; 2026-12-08, the page of the app reaches the Worker for the preview of a shared link ([#221](https://github.com/AIssoufi/calculator/issues/221))

## Context

The neon redesign (`docs/design/refonte-neon/`) adds three features that need a server: shared sessions, where up to four people use one calculator live; accounts; and the sync of the history. The app is a static build on Cloudflare Pages ([0006](0006-deploy-to-cloudflare-pages.md)). A shared session needs a process that holds its state and its WebSocket connections: on Cloudflare, a Durable Object. Pages cannot define one: a Pages project must bind to a Durable Object declared in a separate Worker, and Cloudflare recommends Workers for this case.

## Decision

The pull request of #114 moved the app from Cloudflare Pages to a single Cloudflare Worker, `calculator`, declared in `wrangler.jsonc`, at the same domain:

- the Worker serves the Vite build as static assets, with `not_found_handling = "404-page"`, so an unknown path still gets the built `404.html` with a 404 status;
- `run_worker_first` sends only `/api/*`, `/session/*` and the app routes that have no file (`/s/<id>` for an invitation) to the Worker code; for an app route, the Worker answers with `index.html` and a 200 status, and every page loads its files from the root of the site, since an app route is a folder deep. Until the API and the sessions come, the Worker answers their paths with the 404 page;
- `run_worker_first` also sends `/`, the page of the app, to the Worker code, so that the preview of a shared link (`/?c=…`) titles it with its calculation ([#187](https://github.com/AIssoufi/calculator/issues/187)): a pattern matches the path only, never the query. A visit without a calculation that reads gets the page of the static assets at once, its 304 included;
- `public/_headers` applies to static assets only: Cloudflare does not apply it to responses produced by Worker code. The Worker sets the same security headers on every response it produces (API, WebSocket upgrade, app routes, the 503 page), from one module, `worker/constants.ts`, that `e2e/headers.spec.ts` checks against `_headers`;
- when a request fails, the Worker answers a navigation with `503.html` and a 503 status, at the address asked, and any other request with the status alone;
- the code stays in one project: the front end in `src/`, the Worker in `worker/`, built together by Vite with the Cloudflare plugin, the app into `build/` and the Worker into `build-worker/`, so that no deployment serves the code of the Worker. `vite preview` runs the Worker in workerd, where the end-to-end tests check it. The calculator engine and the number formatter are imported by both, so they stay free of DOM, React and Redux code;
- Workers Builds deploys `master`. Version URLs are not generated for a Worker that has a Durable Object, so pull requests use Worker Previews (`wrangler preview`), which give each pull request its own URL and its own Durable Object namespace. Previews isolate their Durable Objects only: D1 is not isolated, and two previews bound to the same `database_id` share rows, so every preview binds a separate database, `calculator-preview`, in the `previews` block of `wrangler.jsonc`, never the production one;
- the Live check reads the check run that Workers Builds posts on `master`, `Workers Builds: calculator`, named after the Worker.

## Signed-in state without a request

The solo calculator sends no request to the Worker beyond its page and its static files (see [The page of the app](#the-page-of-the-app)). To know whether to show « Se connecter » or the avatar, the app reads a local flag (`localStorage`) set at sign-in and cleared at sign-out. Only when the flag is present does the app call `GET /api/auth/get-session`; a visitor who never signed in makes no request.

## The page of the app

Since 2026-12-08, each visit of `/` runs the Worker code, the one exception to a solo calculator served by static files alone ([#221](https://github.com/AIssoufi/calculator/issues/221)). The apps that show a card for a link run no JavaScript, so only the Worker can give a shared link `/?c=…` its calculation as the title, and Cloudflare picks the Worker code by the path, never by the query.

- It costs one request of the Worker per visit, where the static files are free: the Workers Free plan allows 100,000 a day, far above the traffic of calculator. A visit without a calculation that reads hands the request to the static assets at once, so it takes almost no CPU time.
- The links already shared keep their address and get their preview. The other way, an address of its own for the shared links that alone would reach the Worker, would change the format of the links.
- The preview keeps the image of the site: drawing the card of the calculation takes more CPU than the 10 ms that the Workers Free plan gives a request, and the Worker stays on that plan ([#219](https://github.com/AIssoufi/calculator/issues/219)).
- To go back: remove `/` from `run_worker_first`, and give the shared links an address of their own.

## Alternatives considered

- Keeping Pages and adding a second Worker for the Durable Objects: two projects, two deployments and two configurations to keep in step.
- A separate server (Node.js on a VPS): a machine to maintain, and WebSocket scaling to solve by hand.

## Consequences

- [0006](0006-deploy-to-cloudflare-pages.md) is superseded. The owner connected Workers Builds and moved the domain from the Pages project to the Worker on 2026-12-08, in the order that [Deployment](../deployment/moving-from-pages.md) gives. The Pages project still builds the same `build/` folder, with no domain, as the way back until it stops, not before 2027-01-05.
- [Deployment](../deployment.md), the Live check, which read the `Cloudflare Pages` check run of `master`, and the `<preview>.calculator-1x0.pages.dev` examples changed with the move.
- Two D1 databases exist: production and `calculator-preview`. OAuth providers accept a callback only on the production domain and on one fixed preview alias ([0017](0017-accounts-with-better-auth-and-d1.md)).
- The solo calculator keeps working with no request to the Worker beyond its page and its static files, as long as the visitor never signed in.
