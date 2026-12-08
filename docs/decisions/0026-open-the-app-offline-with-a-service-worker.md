# 0026. Open the app offline with a hand-written service worker

- Date: 2026-12-08
- Status: Accepted
- Revised: 2026-12-08, by CALC-113 (#113): the service worker leaves out the new 503 page and the stylesheet of the error pages, like the 404 page

## Context

`public/manifest.json` makes the calculator installable (`"display": "standalone"`, #45 and #58), but the site had no service worker: without a network, the installed app showed the offline page of the browser, although a calculator needs no network (#68). The neon redesign left the question open: its gap M15 found that the README promised « works offline » with no service worker, and the answer Q10 of the designer kept the service worker out of the redesign until a decision ([`ECARTS.md`](../design/refonte-neon/ECARTS.md), [`REPONSES.md`](../design/refonte-neon/REPONSES.md)). This record is that decision.

Two constraints shape it:

- the Content-Security-Policy of [`public/_headers`](../../public/_headers) requires Trusted Types for scripts, so `navigator.serviceWorker.register` refuses a string: it takes a script URL made by a Trusted Types policy;
- each deployment must reach the visitors at once: `/` is revalidated on every visit (`Cache-Control: no-cache`), and a cached `index.html` must not keep them on an old build.

## Decision

The build writes a service worker of its own, without a dependency:

- [`scripts/service-worker/vite-plugin.mjs`](../../scripts/service-worker/vite-plugin.mjs), a Vite plugin, runs on `vite build` once the bundle and the public folder are written. It lists the files of `build/` that the app loads (every file but the special files of Cloudflare Pages such as `_headers`, the error pages `404.html` and `503.html` and their stylesheet, `og-image.png`, the `.txt` files and the hidden files), hashes their content, and writes `build/sw.js`: the code of [`service-worker.mjs`](../../scripts/service-worker/service-worker.mjs) called with the list of files and a cache name made of the hash of the whole list, `calculator-precache-<16 hexadecimal characters>`. Any change of a cached file changes `sw.js`, which the browser takes as a new version.
- The worker caches these 28 files on install (the page under `/`, since Cloudflare redirects `/index.html` there, as Pages did and as the static assets of the Worker do), revalidated with the server rather than read from the HTTP cache, then takes over at once (`skipWaiting`). On activate, it deletes the caches of the previous deployments, turns on the navigation preload and takes control of the open pages.
- A page comes from the network first, with the navigation preload, so a new deployment shows on the next visit with no reload and no prompt; without a network, or when the network has not answered within 3 seconds (a stalled connection may never fail), the cached page answers, for any path and query, so a shared link opens offline too. Every other file of the site comes from the cache, then from the network; requests to other sites and methods other than GET never reach the worker's code.
- The cache ignores `Vary`: the files of a build never vary with a request header, and `vite preview` varies them on the `Origin` that Chromium sends with module scripts, which would hide every script from the cache.
- [`src/features/offline/registerServiceWorker.ts`](../../src/features/offline/registerServiceWorker.ts) registers `/sw.js` once the page has loaded, in the build only, from a chunk of its own that [`loadAndRegisterServiceWorker.ts`](../../src/features/offline/loadAndRegisterServiceWorker.ts) fetches then, out of the main script (#204), through a Trusted Types policy named `service-worker` that accepts that one URL. A browser without service workers, one that refuses them to the site (Firefox throws from `navigator.serviceWorker` where the site may not store data), or one that refuses this one, keeps the app working online.
- The end-to-end tests block service workers, but in [`e2e/offline.spec.ts`](../../e2e/offline.spec.ts) and the test of the headers that registers the worker under the policy: a worker answers from its cache the requests that `page.route` would otherwise see.

## Alternatives considered

- [`vite-plugin-pwa`](https://vite-pwa-org.netlify.app/) 2.0 with `registerType: 'autoUpdate'`, as the ticket proposed. It generates the same precache with Workbox, but:
  - `workbox-build` brings Babel, Rollup and Terser into the development dependencies, for a list of files and three event listeners;
  - its registration script calls `register` with a string, which the policy refuses, so the app would register the worker itself anyway, with `injectRegister: false`;
  - its update model serves the cached `index.html` first, then reloads the page once the new worker takes over: a visitor would see the previous deployment, then a reload under their fingers.
- A network-first worker for every file: always fresh, but the hashed files of `assets/` never change under the same name, so the network would only slow them down.
- No service worker, as the redesign decided for itself (Q10): the installed app keeps failing without a network.

## Consequences

- The installed app, and any tab of the site, opens and computes without a network after one visit, a shared link included.
- On the first visit, the worker fetches the 28 files, 601,628 B raw: those the page already loaded are revalidated by their `ETag`, and the others are downloaded: mostly the PNG icons (151 kB), then the chunks of the history sheet, the Settings panel and the share code. It received 217,898 B from `vite preview`, which compresses with gzip.
- A deployment shows on the next visit, as before, but an open tab keeps its version until it reloads. A tab of the previous deployment that loads a chunk once the new worker is active fetches it from the network, where the old chunk is gone: the history says so and offers to reload, as it already did after a deployment.
- A page that takes more than 3 seconds to come from the network shows the cached deployment; the next visit shows the new one, which the worker installs meanwhile.
- Offline, every path opens the app, an unknown one included, where the network shows the 404 page.
- `sw.js` is part of the deployment and must stay at the root of the build. To remove the worker, deploy a `sw.js` that deletes the `calculator-precache-` caches and unregisters itself, and keep serving it for months: deleting the file would leave the installed workers answering from their caches until the browser drops them.
- Lighthouse 12 no longer has the PWA category that the ticket mentions: the before and after figures of [`docs/evolution.md`](../evolution.md) measure the offline reload and the four Lighthouse scores instead.
