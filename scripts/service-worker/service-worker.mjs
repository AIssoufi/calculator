/**
 * @typedef {object} ServiceWorkerConfig
 * @property {object} [scope] - The global scope of the service worker, `self`; the tests give a
 *   fake one.
 * @property {string} cacheName - Name of the cache of this deployment.
 * @property {string} cacheNamePrefix - Start of the names of the caches of every deployment.
 * @property {number} networkTimeoutMs - How long a page waits for the network before the cached
 *   page answers, in milliseconds.
 * @property {string} indexPath - URL of the page of the app, relative to the service worker.
 * @property {string[]} precachePaths - URLs of the files to cache, relative to the service worker.
 */

/**
 * The service worker of the app. It runs in the browser, not in Node.js: the build writes its
 * source into `sw.js`, called with the files of the deployment (see `precache.mjs`), so it must use
 * nothing from the scope of this module.
 *
 * - On install, it caches the files of the deployment, revalidated with the server rather than
 *   taken from the HTTP cache, then takes over at once from the worker of a previous deployment.
 * - On activate, it deletes the caches of the previous deployments, turns on the navigation
 *   preload, and takes control of the open pages.
 * - A page is fetched from the network first, so that a new deployment shows at once; without a
 *   network, or when the network has not answered in time, the cached page of the app answers,
 *   whatever its path or query.
 * - Every other file of the site comes from the cache, and from the network when it is not cached.
 *   Requests to other sites, and other methods than GET, never reach the worker's code.
 *
 * @param {ServiceWorkerConfig} config - The scope and the files of the deployment.
 */
export const runServiceWorker = ({
  scope = globalThis,
  cacheName,
  cacheNamePrefix,
  indexPath,
  networkTimeoutMs,
  precachePaths
}) => {
  const toUrl = path => new URL(path, scope.location.href).href;
  const indexUrl = toUrl(indexPath);

  const isCacheOfPreviousDeployment = name =>
    name.startsWith(cacheNamePrefix) && name !== cacheName;

  const precache = async () => {
    const cache = await scope.caches.open(cacheName);

    await cache.addAll(precachePaths.map(path => new Request(toUrl(path), { cache: 'no-cache' })));
    await scope.skipWaiting();
  };

  const activate = async () => {
    const cacheNames = await scope.caches.keys();

    await Promise.all(
      cacheNames.filter(isCacheOfPreviousDeployment).map(name => scope.caches.delete(name))
    );
    await scope.registration.navigationPreload?.enable();
    await scope.clients.claim();
  };

  // The files of the build never vary with a header of the request, whatever the `Vary` of the
  // server: `vite preview` varies them on the `Origin` that Chromium sends with module scripts.
  const matchOptions = { cacheName, ignoreVary: true };

  // What the timer of a page gives when the network has not answered in time.
  const NETWORK_TIMED_OUT = Symbol('network timed out');

  const getCachedPage = () => scope.caches.match(indexUrl, matchOptions);

  const fetchPage = async event =>
    (await event.preloadResponse) ?? (await scope.fetch(event.request));

  // A stalled network, with one bar of signal or behind a captive portal, may never fail: after
  // the timeout, the cached page answers, or the network still does when nothing is cached yet.
  const respondToNavigation = async event => {
    const networkResponse = fetchPage(event);
    let timeoutId;
    const timeout = new Promise(resolve => {
      timeoutId = scope.setTimeout(resolve, networkTimeoutMs, NETWORK_TIMED_OUT);
    });

    // Lets the navigation preload end when the cached page answers first: the browser would
    // cancel it, and warn, once the event is over.
    event.waitUntil(networkResponse.catch(() => undefined));

    try {
      const firstResponse = await Promise.race([networkResponse, timeout]);
      const hasNetworkAnswered = firstResponse !== NETWORK_TIMED_OUT;

      return hasNetworkAnswered
        ? firstResponse
        : ((await getCachedPage()) ?? (await networkResponse));
    } catch {
      return (await getCachedPage()) ?? Response.error();
    } finally {
      scope.clearTimeout(timeoutId);
    }
  };

  const respondFromCache = async request =>
    (await scope.caches.match(request, matchOptions)) ?? scope.fetch(request);

  scope.addEventListener('install', event => event.waitUntil(precache()));
  scope.addEventListener('activate', event => event.waitUntil(activate()));
  scope.addEventListener('fetch', event => {
    const { request } = event;
    const isSameSiteRead =
      request.method === 'GET' && new URL(request.url).origin === scope.location.origin;

    if (!isSameSiteRead) {
      return;
    }

    event.respondWith(
      request.mode === 'navigate' ? respondToNavigation(event) : respondFromCache(request)
    );
  });
};
