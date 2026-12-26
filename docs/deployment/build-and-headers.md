# The build and its headers

`pnpm build` runs `vite build`, which the [Cloudflare plugin of Vite](https://developers.cloudflare.com/workers/vite-plugin/) extends ([`vite.config.js`](../../vite.config.js)):

- the app goes to `build/`: `index.html`, the two error pages, the privacy policy in French and in English, the hashed files under `assets/`, and the files of `public/`;
- the Worker goes to `build-worker/`, apart from the files that a deployment serves, with the `wrangler.json` that `wrangler deploy` and `wrangler preview` read, through `.wrangler/deploy/config.json`;
- every page loads its files from the root of the site: the Worker answers an app route a folder deep, and an unknown path at any depth.

`pnpm start` and `pnpm preview` run the Worker locally in workerd, the runtime of Cloudflare, with the build as its static assets: the end-to-end tests run against `pnpm preview`, with the 404 page, the headers and the routes of the Worker.

Under `pnpm start`, the Worker sends the security headers but the Content-Security-Policy ([#243](https://github.com/AIssoufi/calculator/issues/243)): the dev server of Vite writes the preamble of React Refresh into the page as an inline script, which the policy would block, and React would never start. The Worker reads the mode of Vite, `development` there only: the build replaces it with `production`, so `pnpm preview`, the previews and the site send the whole policy, as [`e2e/headers.spec.ts`](../../e2e/headers.spec.ts) checks, and [`e2e/dev-server.spec.ts`](../../e2e/dev-server.spec.ts) checks that React starts on the page of the dev server.

Three kinds of files of the build matter to the Worker:

- [`public/_headers`](../../public/_headers) is copied into `build/` and sets the cache and security headers of the static assets:
  - the hashed files under `/assets/` are cached for a year;
  - the page is revalidated on every visit, so a new deployment shows at once;
  - every response gets the security headers, as [`e2e/headers.spec.ts`](../../e2e/headers.spec.ts) checks:
    - a Content-Security-Policy that loads only the files of the site, forbids any frame around the page and, with Trusted Types, keeps the scripts from writing strings into the page as HTML or code;
    - HSTS, which keeps the browsers on HTTPS for a year;
    - a Permissions-Policy that turns off the camera, the microphone and the geolocation;
    - `X-Content-Type-Options: nosniff`, which keeps the browsers from running a file of another type as a script or a stylesheet;
    - `Referrer-Policy: strict-origin-when-cross-origin`, which gives another site the origin of the page only, never the calculation and the note of a shared link.

    Cloudflare Pages added the last two to every response by itself, with `Access-Control-Allow-Origin: *`; the Worker sends only what `_headers` sets. The app loads every file from its own origin, which needs no `Access-Control-Allow-Origin`, so the Worker sends none ([#226](https://github.com/AIssoufi/calculator/issues/226)).
- [`404.html`](../../404.html) and [`503.html`](../../503.html) are the static error pages of the neon redesign, built by Vite next to `index.html`, with no script and one stylesheet, [`src/error-pages/error-pages.css`](../../src/error-pages/error-pages.css), built from the tokens. They load their files from the root, since they answer at any depth, as [`e2e/not-found.spec.ts`](../../e2e/not-found.spec.ts) and [`e2e/service-unavailable.spec.ts`](../../e2e/service-unavailable.spec.ts) check. The static assets also serve them at `/404` and `/503`, and redirect `/404.html` and `/503.html` there.
- [`confidentialite.html`](../../confidentialite.html) is the privacy policy, linked by the sign-in dialog: a static page built the same way, with no script and one stylesheet, [`src/privacy-page/privacy-page.css`](../../src/privacy-page/privacy-page.css). [`privacy.html`](../../privacy.html) is the same page in English, with the same stylesheet. The service worker caches neither them nor the error pages, which the app never shows.
- `sw.js`, the service worker that opens the app offline ([decision 0026](../decisions/0026-open-the-app-offline-with-a-service-worker.md)), which the build writes at the root of `build/`, so that it controls every page of the site. Each deployment that changes a file of the app changes `sw.js`, which the browsers check on each visit: the visitors get the new deployment at their next visit, and the new worker replaces the cache of the previous one. Never delete `sw.js` from a deployment: the installed workers would keep answering from their caches. To remove the worker, deploy a `sw.js` that deletes the `calculator-precache-` caches and unregisters itself, and keep serving it.
