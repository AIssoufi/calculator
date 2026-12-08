# 0015. Host the app and its server on one Cloudflare Worker

- Date: 2026-12-06
- Status: Accepted
- Revised: 2026-12-06, after the gap report of the redesign (R11, R12)

## Context

The neon redesign (`docs/design/refonte-neon/`) adds three features that need a server: shared sessions, where up to four people use one calculator live; accounts; and the sync of the history. The app is a static build on Cloudflare Pages ([0006](0006-deploy-to-cloudflare-pages.md)). A shared session needs a process that holds its state and its WebSocket connections: on Cloudflare, a Durable Object. Pages cannot define one: a Pages project must bind to a Durable Object declared in a separate Worker, and Cloudflare recommends Workers for this case.

## Decision

The app moves from Cloudflare Pages to a single Cloudflare Worker, at the same domain:

- the Worker serves the Vite build as static assets, with `not_found_handling = "404-page"`, so an unknown path still gets the built `404.html` with a 404 status;
- `run_worker_first` sends only `/api/*`, `/session/*` and the app routes that have no file (`/s/<id>` for an invitation) to the Worker code; for an app route, the Worker answers with `index.html` and a 200 status;
- `public/_headers` applies to static assets only: Cloudflare does not apply it to responses produced by Worker code. The Worker sets the same security headers on every response it produces (API, WebSocket upgrade, app routes, the 503 page), from one module that `e2e/headers.spec.ts` checks against `_headers`;
- the code stays in one project: the front end in `src/`, the Worker in `worker/`, built together by Vite with the Cloudflare plugin. The calculator engine and the number formatter are imported by both, so they stay free of DOM, React and Redux code;
- Workers Builds deploys `master`. Version URLs are not generated for a Worker that has a Durable Object, so pull requests use Worker Previews, which give each pull request its own URL and its own Durable Object namespace. D1 is not isolated: two previews bound to the same `database_id` share rows, so every preview binds a separate database, `calculator-preview`, never the production one;
- the Live check reads the check run that Workers Builds posts on `master`; its exact name is read from the first deployment and written into the script in the same pull request.

## Signed-in state without a request

The solo calculator sends no request to the Worker beyond its static files. To know whether to show « Se connecter » or the avatar, the app reads a local flag (`localStorage`) set at sign-in and cleared at sign-out. Only when the flag is present does the app call `GET /api/auth/get-session`; a visitor who never signed in makes no request.

## Alternatives considered

- Keeping Pages and adding a second Worker for the Durable Objects: two projects, two deployments and two configurations to keep in step.
- A separate server (Node.js on a VPS): a machine to maintain, and WebSocket scaling to solve by hand.

## Consequences

- [0006](0006-deploy-to-cloudflare-pages.md) is superseded once the move is merged.
- The Deployment section of the README, the Live check (which reads the `Cloudflare Pages` check run of `master` today) and the `<preview>.calculator-1x0.pages.dev` examples change with the move.
- Two D1 databases exist: production and `calculator-preview`. OAuth providers accept a callback only on the production domain and on one fixed preview alias ([0017](0017-accounts-with-better-auth-and-d1.md)).
- The solo calculator keeps working with no request to the Worker beyond its static files, as long as the visitor never signed in.
