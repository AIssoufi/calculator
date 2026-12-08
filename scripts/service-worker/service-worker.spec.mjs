import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import {
  createFakeScope,
  dispatchFetchEvent,
  dispatchLifecycleEvent
} from './fixtures/fake-scope.mjs';
import { runServiceWorker } from './service-worker.mjs';

const CACHE_NAME_PREFIX = 'calculator-precache-';
const CACHE_NAME = `${CACHE_NAME_PREFIX}new`;
const PREVIOUS_CACHE_NAME = `${CACHE_NAME_PREFIX}old`;
/** A cache that another script of the site could open, which the worker must keep. */
const OTHER_CACHE_NAME = 'calculator-history';

const ORIGIN = 'https://calculator.test';
const INDEX_URL = `${ORIGIN}/`;
const SCRIPT_URL = `${ORIGIN}/assets/index-abc.js`;
const FONT_URL = `${ORIGIN}/fonts/sora/sora-400-600.woff2`;

/** The page and the files of the deployment that the worker caches. */
const PRECACHE_PATHS = ['./', 'assets/index-abc.js', 'fonts/sora/sora-400-600.woff2'];

/** What the server sends for the deployment that the worker caches. */
const DEPLOYED_BODIES = {
  [INDEX_URL]: '<title>Calculatrice</title>',
  [SCRIPT_URL]: 'console.log("app")',
  [FONT_URL]: 'wOF2'
};

/** The page of a later deployment, which the server sends once the worker has cached its own. */
const NEXT_INDEX_BODY = '<title>Calculatrice, nouvelle version</title>';

/** How long a page waits for the network, in milliseconds. */
const NETWORK_TIMEOUT_MS = 3000;

/** Lets the pending promises of the worker settle, past the mock timers. */
const flushPromises = () => new Promise(resolve => setImmediate(resolve));

/** Starts the worker of the deployment in a fake scope. */
const startWorker = (scopeParams = {}) => {
  const fake = createFakeScope({ bodiesByUrl: { ...DEPLOYED_BODIES }, ...scopeParams });

  runServiceWorker({
    scope: fake.scope,
    cacheName: CACHE_NAME,
    cacheNamePrefix: CACHE_NAME_PREFIX,
    indexPath: './',
    networkTimeoutMs: NETWORK_TIMEOUT_MS,
    precachePaths: PRECACHE_PATHS
  });

  return fake;
};

/** Starts the worker and installs it, which caches the deployment. */
const startInstalledWorker = async (scopeParams = {}) => {
  const fake = startWorker(scopeParams);

  await dispatchLifecycleEvent({ listeners: fake.listeners, type: 'install' });
  fake.network.requests.length = 0;

  return fake;
};

describe('runServiceWorker', () => {
  it('listens to install, activate and fetch', () => {
    const { listeners } = startWorker();

    assert.deepEqual([...listeners.keys()].sort(), ['activate', 'fetch', 'install']);
  });

  describe('install', () => {
    it('caches every file of the deployment, revalidated with the server, the page under /', async () => {
      const { scope, listeners } = startWorker();

      await dispatchLifecycleEvent({ listeners, type: 'install' });

      const cache = scope.caches.cachesByName.get(CACHE_NAME);

      assert.deepEqual([...cache.responses.keys()], [INDEX_URL, SCRIPT_URL, FONT_URL]);
      assert.deepEqual(
        cache.addedRequests.map(request => request.cache),
        ['no-cache', 'no-cache', 'no-cache']
      );
      assert.equal(await cache.responses.get(INDEX_URL).text(), DEPLOYED_BODIES[INDEX_URL]);
    });

    it('takes over from the worker of the previous deployment once cached', async () => {
      const { scope, listeners } = startWorker();

      await dispatchLifecycleEvent({ listeners, type: 'install' });

      assert.equal(scope.skipWaiting.mock.callCount(), 1);
    });

    it('fails, caching nothing and keeping the previous worker, when a file is missing', async () => {
      const { scope, listeners } = startWorker({ bodiesByUrl: { [INDEX_URL]: 'page only' } });

      await assert.rejects(dispatchLifecycleEvent({ listeners, type: 'install' }), TypeError);
      assert.equal(scope.caches.cachesByName.get(CACHE_NAME).responses.size, 0);
      assert.equal(scope.skipWaiting.mock.callCount(), 0);
    });

    it('fails, keeping the previous worker, without a network', async () => {
      const { scope, network, listeners } = startWorker();

      network.isOffline = true;

      await assert.rejects(dispatchLifecycleEvent({ listeners, type: 'install' }), TypeError);
      assert.equal(scope.skipWaiting.mock.callCount(), 0);
    });
  });

  describe('activate', () => {
    it('deletes the caches of the previous deployments only', async () => {
      const { scope, listeners } = startWorker();

      await scope.caches.open(PREVIOUS_CACHE_NAME);
      await scope.caches.open(OTHER_CACHE_NAME);
      await scope.caches.open(CACHE_NAME);
      await dispatchLifecycleEvent({ listeners, type: 'activate' });

      assert.deepEqual(await scope.caches.keys(), [OTHER_CACHE_NAME, CACHE_NAME]);
    });

    it('turns on the navigation preload and takes control of the open pages', async () => {
      const { scope, listeners, navigationPreload } = startWorker();

      await dispatchLifecycleEvent({ listeners, type: 'activate' });

      assert.equal(navigationPreload.enable.mock.callCount(), 1);
      assert.equal(scope.clients.claim.mock.callCount(), 1);
    });

    it('takes control of the open pages where the browser has no navigation preload', async () => {
      const { scope, listeners } = startWorker({ hasNavigationPreload: false });

      await dispatchLifecycleEvent({ listeners, type: 'activate' });

      assert.equal(scope.clients.claim.mock.callCount(), 1);
    });
  });

  describe('fetch of a page', () => {
    let fake;

    beforeEach(async () => {
      fake = await startInstalledWorker({
        bodiesByUrl: { ...DEPLOYED_BODIES, [`${ORIGIN}/next`]: NEXT_INDEX_BODY }
      });
    });

    it('answers with the network, so that a new deployment shows at once', async () => {
      const response = await dispatchFetchEvent({
        listeners: fake.listeners,
        request: { url: `${ORIGIN}/next`, mode: 'navigate' }
      });

      assert.equal(await response.text(), NEXT_INDEX_BODY);
    });

    it('answers with the navigation preload when the browser made one, without a second fetch', async () => {
      const response = await dispatchFetchEvent({
        listeners: fake.listeners,
        request: { url: INDEX_URL, mode: 'navigate' },
        preloadResponse: Promise.resolve(new Response(NEXT_INDEX_BODY))
      });

      assert.equal(await response.text(), NEXT_INDEX_BODY);
      assert.equal(fake.network.requests.length, 0);
    });

    it('lets an error page of the server through, such as the 404 page', async () => {
      const response = await dispatchFetchEvent({
        listeners: fake.listeners,
        request: { url: `${ORIGIN}/does-not-exist`, mode: 'navigate' }
      });

      assert.equal(response.status, 404);
    });

    for (const pathname of ['/', '/?c=1250x12%25&n=TVA', '/index.html', '/does-not-exist']) {
      it(`answers ${pathname} with the cached page of the app without a network`, async () => {
        fake.network.isOffline = true;

        const response = await dispatchFetchEvent({
          listeners: fake.listeners,
          request: { url: `${ORIGIN}${pathname}`, mode: 'navigate' }
        });

        assert.equal(await response.text(), DEPLOYED_BODIES[INDEX_URL]);
      });
    }

    it('answers with the cached page when the navigation preload fails', async () => {
      const response = await dispatchFetchEvent({
        listeners: fake.listeners,
        request: { url: INDEX_URL, mode: 'navigate' },
        preloadResponse: Promise.reject(new TypeError('Failed to fetch'))
      });

      assert.equal(await response.text(), DEPLOYED_BODIES[INDEX_URL]);
    });

    it('answers with a network error without a network nor a cached page', async () => {
      const { listeners, network } = startWorker();

      network.isOffline = true;

      const response = await dispatchFetchEvent({
        listeners,
        request: { url: INDEX_URL, mode: 'navigate' }
      });

      assert.equal(response.type, 'error');
    });
  });

  describe('fetch of a page on a stalled network', () => {
    let fake;
    /** The navigation preload, which answers or fails when a test says so. */
    let preload;

    beforeEach(async () => {
      fake = await startInstalledWorker();
      preload = Promise.withResolvers();
      mock.timers.enable({ apis: ['setTimeout'] });
    });

    afterEach(() => {
      mock.timers.reset();
    });

    /** Asks the worker for the page, which the navigation preload brings. */
    const navigate = ({ listeners = fake.listeners, work = [] } = {}) =>
      dispatchFetchEvent({
        listeners,
        request: { url: INDEX_URL, mode: 'navigate' },
        preloadResponse: preload.promise,
        work
      });

    it('answers with the cached page once the network has not answered in time', async () => {
      const response = navigate();

      mock.timers.tick(NETWORK_TIMEOUT_MS);

      assert.equal(await (await response).text(), DEPLOYED_BODIES[INDEX_URL]);
    });

    it('answers with the network when it answers just before the timeout', async () => {
      const response = navigate();

      mock.timers.tick(NETWORK_TIMEOUT_MS - 1);
      preload.resolve(new Response(NEXT_INDEX_BODY));

      assert.equal(await (await response).text(), NEXT_INDEX_BODY);
    });

    it('keeps the navigation preload going once the cached page has answered', async () => {
      const work = [];
      const response = navigate({ work });

      mock.timers.tick(NETWORK_TIMEOUT_MS);
      await response;
      preload.resolve(new Response(NEXT_INDEX_BODY));

      assert.equal(work.length, 1);
      assert.equal(await (await work[0]).text(), NEXT_INDEX_BODY);
    });

    it('keeps the worker alive without an error when the network fails after the cached page', async () => {
      const work = [];
      const response = navigate({ work });

      mock.timers.tick(NETWORK_TIMEOUT_MS);
      await response;
      preload.reject(new TypeError('Failed to fetch'));

      assert.equal(await work[0], undefined);
    });

    it('stops its timer once the network has answered', async () => {
      const setTimeoutSpy = mock.method(fake.scope, 'setTimeout');
      const clearTimeoutSpy = mock.method(fake.scope, 'clearTimeout');
      const response = navigate();

      preload.resolve(new Response(NEXT_INDEX_BODY));
      await response;

      assert.equal(clearTimeoutSpy.mock.callCount(), 1);
      assert.equal(clearTimeoutSpy.mock.calls[0].arguments[0], setTimeoutSpy.mock.calls[0].result);
    });

    describe('before the worker has cached the page', () => {
      it('waits for the network after the timeout', async () => {
        const { listeners } = startWorker();
        const response = navigate({ listeners });

        mock.timers.tick(NETWORK_TIMEOUT_MS);
        await flushPromises();
        preload.resolve(new Response(NEXT_INDEX_BODY));

        assert.equal(await (await response).text(), NEXT_INDEX_BODY);
      });

      it('answers with a network error when the network fails after the timeout', async () => {
        const { listeners } = startWorker();
        const response = navigate({ listeners });

        mock.timers.tick(NETWORK_TIMEOUT_MS);
        await flushPromises();
        preload.reject(new TypeError('Failed to fetch'));

        assert.equal((await response).type, 'error');
      });
    });
  });

  describe('fetch of a file', () => {
    let fake;

    beforeEach(async () => {
      fake = await startInstalledWorker({
        bodiesByUrl: { ...DEPLOYED_BODIES, [`${ORIGIN}/api/me`]: '{}' }
      });
    });

    it('answers a cached file from the cache, without the network', async () => {
      fake.network.isOffline = true;

      const response = await dispatchFetchEvent({
        listeners: fake.listeners,
        request: { url: FONT_URL }
      });

      assert.equal(await response.text(), DEPLOYED_BODIES[FONT_URL]);
      assert.equal(fake.network.requests.length, 0);
    });

    it('answers from the cache, without a network, files and a page that the server varies', async () => {
      const { listeners, network } = await startInstalledWorker({
        responseHeaders: { Vary: 'Origin' }
      });

      network.isOffline = true;

      const fileResponse = await dispatchFetchEvent({ listeners, request: { url: SCRIPT_URL } });
      const pageResponse = await dispatchFetchEvent({
        listeners,
        request: { url: INDEX_URL, mode: 'navigate' }
      });

      assert.equal(await fileResponse.text(), DEPLOYED_BODIES[SCRIPT_URL]);
      assert.equal(await pageResponse.text(), DEPLOYED_BODIES[INDEX_URL]);
    });

    it('fetches a file that is not cached', async () => {
      const response = await dispatchFetchEvent({
        listeners: fake.listeners,
        request: { url: `${ORIGIN}/api/me` }
      });

      assert.equal(await response.text(), '{}');
    });

    it('fetches a cached file asked with a query, which is another URL', async () => {
      await dispatchFetchEvent({ listeners: fake.listeners, request: { url: `${FONT_URL}?v=2` } });

      assert.deepEqual(
        fake.network.requests.map(request => request.url),
        [`${FONT_URL}?v=2`]
      );
    });

    it('fails like the network for a file that is not cached, without a network', async () => {
      fake.network.isOffline = true;

      await assert.rejects(
        dispatchFetchEvent({ listeners: fake.listeners, request: { url: `${ORIGIN}/api/me` } }),
        TypeError
      );
    });

    it('lets the browser fetch the requests to other sites and the other methods', () => {
      const ignoredRequests = [
        { url: 'https://fonts.example/sora.woff2' },
        { url: 'https://evil.example/', mode: 'navigate' },
        { url: `${ORIGIN}/api/history`, method: 'POST' },
        { url: INDEX_URL, method: 'HEAD' }
      ];

      for (const request of ignoredRequests) {
        assert.equal(dispatchFetchEvent({ listeners: fake.listeners, request }), undefined);
      }
    });
  });
});
