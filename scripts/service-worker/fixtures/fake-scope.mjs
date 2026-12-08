import { mock } from 'node:test';

/** URL of the service worker in the tests, at the root of the site. */
export const SERVICE_WORKER_URL = 'https://calculator.test/sw.js';

/** Status of the answer of the fake network to a URL it does not serve. */
const NOT_FOUND_STATUS = 404;

/**
 * @typedef {object} FakeRequest
 * @property {string} url - Absolute URL.
 * @property {string} [method] - HTTP method, `GET` when absent.
 * @property {string} [mode] - Mode of the request, `navigate` for a page.
 * @property {string} [cache] - Cache mode, `no-cache` to revalidate with the server.
 */

/** Gives the URL of a request, or of a URL given as is. */
const toUrl = request => (typeof request === 'string' ? request : request.url);

/** A cache of the Cache API, as far as the service worker uses it. */
class FakeCache {
  /** @param {(request: FakeRequest) => Promise<Response>} fetch - The network of the scope. */
  constructor(fetch) {
    this.fetch = fetch;
    /** @type {Map<string, Response>} */
    this.responses = new Map();
    /** @type {FakeRequest[]} */
    this.addedRequests = [];
  }

  /** Fetches every request, then stores them all, or none when one fails, as browsers do. */
  async addAll(requests) {
    const responses = await Promise.all(requests.map(request => this.fetch(request)));

    if (responses.some(response => !response.ok)) {
      throw new TypeError('Cache.addAll(): a request failed');
    }

    requests.forEach((request, index) => {
      this.addedRequests.push(request);
      this.responses.set(toUrl(request), responses[index]);
    });
  }
}

/** The caches of the scope, as far as the service worker uses them. */
class FakeCacheStorage {
  /** @param {(request: FakeRequest) => Promise<Response>} fetch - The network of the scope. */
  constructor(fetch) {
    this.fetch = fetch;
    /** @type {Map<string, FakeCache>} */
    this.cachesByName = new Map();
  }

  async open(name) {
    if (!this.cachesByName.has(name)) {
      this.cachesByName.set(name, new FakeCache(this.fetch));
    }

    return this.cachesByName.get(name);
  }

  async keys() {
    return [...this.cachesByName.keys()];
  }

  async delete(name) {
    return this.cachesByName.delete(name);
  }

  /**
   * Finds the response of a URL in the named cache; none without a name, unlike browsers. A
   * response with a `Vary` header matches only with `ignoreVary`: a browser compares the varied
   * headers of both requests, which differ when the page sends one that the worker did not, such
   * as the `Origin` of a module script.
   */
  async match(request, { cacheName, ignoreVary = false } = {}) {
    const response = this.cachesByName.get(cacheName)?.responses.get(toUrl(request));
    const isHiddenByVary = !ignoreVary && Boolean(response?.headers.has('vary'));

    return isHiddenByVary ? undefined : response;
  }
}

/**
 * Creates the global scope of a service worker, with a fake network that serves the given bodies
 * and answers 404 elsewhere, or fails every request once `network.isOffline` is set. It keeps the
 * listeners of the worker, and the requests that reach the network.
 *
 * @param {object} [params] - The site served by the network.
 * @param {Record<string, string>} [params.bodiesByUrl] - Body of each URL that the site serves.
 * @param {boolean} [params.hasNavigationPreload] - Whether the browser has navigation preload.
 * @param {Record<string, string>} [params.responseHeaders] - Headers of every answer of the site.
 * @returns {object} The scope, its network and its listeners.
 */
export const createFakeScope = ({
  bodiesByUrl = {},
  hasNavigationPreload = true,
  responseHeaders = {}
} = {}) => {
  const network = { isOffline: false, requests: [] };
  const fetch = async request => {
    network.requests.push(request);

    if (network.isOffline) {
      throw new TypeError('Failed to fetch');
    }

    const body = bodiesByUrl[toUrl(request)];

    return body === undefined
      ? new Response('Not found', { status: NOT_FOUND_STATUS })
      : new Response(body, { headers: responseHeaders });
  };
  /** @type {Map<string, (event: object) => void>} */
  const listeners = new Map();
  const navigationPreload = { enable: mock.fn(async () => {}) };
  const scope = {
    location: new URL(SERVICE_WORKER_URL),
    caches: new FakeCacheStorage(fetch),
    fetch,
    skipWaiting: mock.fn(async () => {}),
    clients: { claim: mock.fn(async () => {}) },
    registration: hasNavigationPreload ? { navigationPreload } : {},
    // Read at each call, so that the mock timers of node:test replace them.
    setTimeout: (...args) => globalThis.setTimeout(...args),
    clearTimeout: timeoutId => globalThis.clearTimeout(timeoutId),
    addEventListener: (type, listener) => listeners.set(type, listener)
  };

  return { scope, network, listeners, navigationPreload };
};

/**
 * Sends a lifecycle event, `install` or `activate`, to the worker, and waits for the promise it
 * gave to `waitUntil`.
 *
 * @param {object} params - The listeners of the worker and the type of the event.
 * @param {Map<string, (event: object) => void>} params.listeners - The listeners of the worker.
 * @param {string} params.type - `install` or `activate`.
 * @returns {Promise<void>} Settles as the work of the worker does.
 */
export const dispatchLifecycleEvent = async ({ listeners, type }) => {
  const event = {
    work: undefined,
    waitUntil(promise) {
      this.work = promise;
    }
  };

  listeners.get(type)(event);
  await event.work;
};

/**
 * Sends a request to the worker, as the browser does for each request of its pages.
 *
 * @param {object} params - The listeners of the worker and the request.
 * @param {Map<string, (event: object) => void>} params.listeners - The listeners of the worker.
 * @param {FakeRequest} params.request - The request of the page.
 * @param {Promise<Response | undefined>} [params.preloadResponse] - The navigation preload.
 * @param {Promise<unknown>[]} [params.work] - Receives the promises that the worker gives to
 *   `waitUntil`, which the browser keeps the worker alive for.
 * @returns {Promise<Response> | undefined} The answer of the worker, or `undefined` when it lets
 *   the browser fetch the request itself.
 */
export const dispatchFetchEvent = ({
  listeners,
  request,
  preloadResponse = Promise.resolve(undefined),
  work = []
}) => {
  const event = {
    request: { method: 'GET', mode: 'cors', ...request },
    preloadResponse,
    response: undefined,
    respondWith(response) {
      this.response = response;
    },
    waitUntil(promise) {
      work.push(promise);
    }
  };

  listeners.get('fetch')(event);

  return event.response;
};
