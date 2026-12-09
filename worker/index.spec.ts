import type { DatabaseSync } from 'node:sqlite';

import { serveAuth } from './auth/serveAuth';
import { createTestDatabase } from './auth/testUtils';
import {
  PAGE_CACHE_CONTROL,
  SECURITY_HEADERS,
  SERVICE_UNAVAILABLE_CACHE_CONTROL,
  SERVICE_UNAVAILABLE_TEXT
} from './constants';
import worker from './index';
import { stubWebSocketRuntime, type UpgradedResponse } from './testing/webSocketRuntime';
import type { Env } from './types';

// Better Auth itself, which a test replaces once by an answer it cannot give on demand.
vi.mock('./auth/serveAuth', async importOriginal => {
  const original = await importOriginal<typeof import('./auth/serveAuth')>();

  return { serveAuth: vi.fn(original.serveAuth) };
});

const SITE = 'https://calculator.issoufi.fr';

// The policy of public/_headers, and the security headers that the dev server of Vite sends:
// all but the policy (#243).
const { 'Content-Security-Policy': POLICY, ...HEADERS_WITHOUT_POLICY } = SECURITY_HEADERS;

// The pages of the build, as the static assets serve them: `/` for index.html, `/503` for
// 503.html, and 404.html for any path that matches no file.
const INDEX_HTML = '<head><title>Calculatrice</title></head>';
const SERVICE_UNAVAILABLE_HTML = '<title>Service indisponible | Calculatrice</title>';
const NOT_FOUND_HTML = '<title>Page introuvable | Calculatrice</title>';
const HTML_TYPE = 'text/html; charset=utf-8';
const ASSET_CACHE_CONTROL = 'public, max-age=0, must-revalidate';

// The headers that a browser sends to open a page, and those of a script that fetches data.
const NAVIGATION_HEADERS = { 'Sec-Fetch-Mode': 'navigate', Accept: 'text/html' };
const DATA_HEADERS = { 'Sec-Fetch-Mode': 'cors', Accept: 'application/json' };

/** What the fake static assets do with each request. */
type ServeAsset = (request: Request) => Response | Promise<Response>;

/** The static assets of the build, with the 404 page of a path that matches no file. */
const serveBuild: ServeAsset = request => {
  const { pathname } = new URL(request.url);
  const htmlHeaders = { 'Content-Type': HTML_TYPE, 'Cache-Control': ASSET_CACHE_CONTROL };

  if (pathname === '/') {
    return request.headers.get('If-None-Match') === '"index"'
      ? new Response(null, { status: 304, headers: { ETag: '"index"' } })
      : new Response(INDEX_HTML, { headers: { ...htmlHeaders, ETag: '"index"' } });
  }

  if (pathname === '/503') {
    return new Response(SERVICE_UNAVAILABLE_HTML, { headers: htmlHeaders });
  }

  return new Response(NOT_FOUND_HTML, { status: 404, headers: htmlHeaders });
};

/** What the fake Durable Object of a session answers. */
type ServeSession = (request: Request) => Response | Promise<Response>;

/** A session that accepts the WebSocket, with a 200 status in place of the 101 of the runtime. */
const acceptSession: ServeSession = () => new Response('session');

/**
 * Bindings of the Worker whose static assets answer with `serveAsset` and whose sessions with
 * `serveSession`, and record each request.
 */
const createEnv = (serveAsset: ServeAsset = serveBuild, serveSession = acceptSession) => {
  const fetchAsset = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) =>
    serveAsset(new Request(input, init))
  );
  const fetchSession = vi.fn(async (request: Request) => serveSession(request));
  const checkStorage = vi.fn(async (): Promise<void> => undefined);
  const getSession = vi.fn(() => ({ fetch: fetchSession, checkStorage }));
  const env = { ASSETS: { fetch: fetchAsset }, SESSIONS: { getByName: getSession } };

  return { env: env as unknown as Env, fetchAsset, getSession, fetchSession, checkStorage };
};

/** Static assets that fail, as a service that the Worker needs might. */
const failingAssets: ServeAsset = () => {
  throw new Error('The service failed.');
};

/** Parameters of {@link fetchFromWorker}. */
interface FetchFromWorkerParams {
  /** The path of the site, with its query. */
  pathname: string;
  /** The bindings of the Worker. */
  env: Env;
  /** The method and the headers of the request. */
  init?: RequestInit;
}

/** Asks the Worker for a path of the site. */
const fetchFromWorker = ({ pathname, env, init }: FetchFromWorkerParams) =>
  worker.fetch(new Request(`${SITE}${pathname}`, init) as Parameters<typeof worker.fetch>[0], env);

const expectSecurityHeaders = (response: Response) => {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    expect(response.headers.get(name), name).toBe(value);
  }
};

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('an app route', () => {
  it('gets the page of the app with a 200 status, the security headers and no cache', async () => {
    const { env, fetchAsset } = createEnv();

    const response = await fetchFromWorker({
      pathname: '/s/7f3a9c',
      env,
      init: { headers: NAVIGATION_HEADERS }
    });

    expect(response.status).toBe(200);
    expect(await response.text()).toBe(INDEX_HTML);
    expect(response.headers.get('Content-Type')).toBe(HTML_TYPE);
    expect(response.headers.get('Cache-Control')).toBe(PAGE_CACHE_CONTROL);
    expectSecurityHeaders(response);
    expect(new URL((fetchAsset.mock.calls[0][0] as Request).url).pathname).toBe('/');
  });

  it('keeps its query and gives the page whatever the query', async () => {
    const { env } = createEnv();

    const response = await fetchFromWorker({ pathname: '/s/7f3a9c?from=link', env });

    expect(response.status).toBe(200);
    expect(await response.text()).toBe(INDEX_HTML);
  });

  it('gets a 304 with the security headers when the browser has the page already', async () => {
    const { env } = createEnv();

    const response = await fetchFromWorker({
      pathname: '/s/7f3a9c',
      env,
      init: { headers: { 'If-None-Match': '"index"' } }
    });

    expect(response.status).toBe(304);
    expectSecurityHeaders(response);
  });
});

describe('the page of the app', () => {
  it('gets the title of the calculation of a valid link, with the security headers', async () => {
    const { env } = createEnv();

    const response = await fetchFromWorker({
      pathname: '/?c=2x3',
      env,
      init: { headers: NAVIGATION_HEADERS }
    });
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(html).toContain('<meta property="og:title" content="2 × 3 = 6" />');
    expect(html).toContain(`<meta property="og:url" content="${SITE}/?c=2x3" />`);
    expect(response.headers.get('Cache-Control')).toBe(PAGE_CACHE_CONTROL);
    expectSecurityHeaders(response);
  });

  for (const pathname of ['/', '/?c=2x', '/?n=TVA']) {
    it(`gets the page of the static assets, without cache, at ${pathname}`, async () => {
      const { env } = createEnv();

      const response = await fetchFromWorker({ pathname, env });

      expect(response.status).toBe(200);
      expect(await response.text()).toBe(INDEX_HTML);
      expect(response.headers.get('ETag')).toBe('"index"');
      expect(response.headers.get('Cache-Control')).toBe(PAGE_CACHE_CONTROL);
      expectSecurityHeaders(response);
    });
  }
});

describe('the mode of Vite', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('gives the page of a build the whole Content-Security-Policy', async () => {
    vi.stubEnv('MODE', 'production');
    const { env } = createEnv();

    const response = await fetchFromWorker({ pathname: '/', env });

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Security-Policy')).toBe(POLICY);
    expectSecurityHeaders(response);
  });

  // Vite writes the preamble of React Refresh into the page of its dev server as an inline script,
  // which the policy blocks: React would never start (#243).
  const DEV_SERVER_PAGES = [
    { pathname: '/', html: INDEX_HTML },
    { pathname: '/s/7f3a9c', html: INDEX_HTML },
    { pathname: '/api/notes', html: NOT_FOUND_HTML }
  ];

  for (const { pathname, html } of DEV_SERVER_PAGES) {
    it(`sends the other security headers, but no policy, under the dev server at ${pathname}`, async () => {
      vi.stubEnv('MODE', 'development');
      const { env } = createEnv();

      const response = await fetchFromWorker({ pathname, env });

      expect(await response.text()).toBe(html);
      expect(response.headers.get('Content-Security-Policy')).toBeNull();

      for (const [name, value] of Object.entries(HEADERS_WITHOUT_POLICY)) {
        expect(response.headers.get(name), name).toBe(value);
      }
    });
  }
});

describe('the WebSocket of a session', () => {
  const SESSION_ID = 'q7Hk2Lm9Xa4TbN8vRc3PwE';
  const WEBSOCKET_HEADERS = { Upgrade: 'websocket', Origin: SITE };

  it('goes to the Durable Object of the session, whose answer goes as it is', async () => {
    const { env, fetchAsset, getSession } = createEnv();

    const response = await fetchFromWorker({
      pathname: `/session/${SESSION_ID}`,
      env,
      init: { headers: WEBSOCKET_HEADERS }
    });

    expect(await response.text()).toBe('session');
    expect(response.headers.get('Content-Security-Policy')).toBeNull();
    expect(getSession).toHaveBeenCalledWith(SESSION_ID);
    expect(fetchAsset).not.toHaveBeenCalled();
  });

  it('gets a 426 status with the security headers when it opens no WebSocket', async () => {
    const { env, getSession } = createEnv();

    const response = await fetchFromWorker({ pathname: `/session/${SESSION_ID}`, env });

    expect(response.status).toBe(426);
    expectSecurityHeaders(response);
    expect(getSession).not.toHaveBeenCalled();
  });

  it('tells the browser that the sessions are unavailable when the session fails', async () => {
    const failure = new Error('The Durable Object failed.');
    const { env } = createEnv(serveBuild, () => {
      throw failure;
    });
    const runtime = stubWebSocketRuntime();

    const response = (await fetchFromWorker({
      pathname: `/session/${SESSION_ID}`,
      env,
      init: { headers: WEBSOCKET_HEADERS }
    })) as UpgradedResponse;

    expect(response.upgradedStatus).toBe(101);
    expect(runtime.lastServerSocket?.sent).toEqual([{ type: 'closed', reason: 'unavailable' }]);
    expect(console.error).toHaveBeenCalledWith(
      'The Durable Object of a session could not be reached.',
      failure
    );
    expect(console.error).not.toHaveBeenCalledWith(
      `GET /session/${SESSION_ID} failed.`,
      expect.anything()
    );
  });
});

describe('the status of the sessions', () => {
  const STATUS_PATH = '/session/0000000000000000000000/status';

  it('reads the session of the monitor and answers 200, without the static assets', async () => {
    const { env, fetchAsset, getSession, fetchSession, checkStorage } = createEnv();

    const response = await fetchFromWorker({ pathname: STATUS_PATH, env });

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expectSecurityHeaders(response);
    expect(getSession).toHaveBeenCalledExactlyOnceWith('0000000000000000000000');
    expect(checkStorage).toHaveBeenCalledOnce();
    expect(fetchSession).not.toHaveBeenCalled();
    expect(fetchAsset).not.toHaveBeenCalled();
  });

  it('answers 503 without a page, even to a navigation, when the session fails', async () => {
    const { env, fetchAsset, checkStorage } = createEnv();

    checkStorage.mockRejectedValueOnce(new Error('The Durable Object failed.'));

    const response = await fetchFromWorker({
      pathname: STATUS_PATH,
      env,
      init: { headers: NAVIGATION_HEADERS }
    });

    expect(response.status).toBe(503);
    expect(await response.text()).toBe('');
    expectSecurityHeaders(response);
    expect(fetchAsset).not.toHaveBeenCalled();
  });

  it('refuses another method with a 405 status', async () => {
    const { env, getSession } = createEnv();

    const response = await fetchFromWorker({
      pathname: STATUS_PATH,
      env,
      init: { method: 'POST' }
    });

    expect(response.status).toBe(405);
    expect(getSession).not.toHaveBeenCalled();
  });

  it('opens no WebSocket to the session of the monitor', async () => {
    const { env, getSession } = createEnv();

    const response = await fetchFromWorker({
      pathname: '/session/0000000000000000000000',
      env,
      init: { headers: { Upgrade: 'websocket', Origin: SITE } }
    });

    expect(response.status).toBe(404);
    expect(await response.text()).toBe(NOT_FOUND_HTML);
    expect(getSession).not.toHaveBeenCalled();
  });
});

describe('another path of the Worker', () => {
  for (const pathname of [
    '/api/notes',
    '/session/7f3a9c',
    '/session/q7Hk2Lm9Xa4TbN8vRc3PwE/status',
    '/session/0000000000000000000000/status/',
    '/s/',
    '/s/7f3a9c/more'
  ]) {
    it(`gets the 404 page of the static assets with the security headers at ${pathname}`, async () => {
      const { env, fetchAsset } = createEnv();

      const response = await fetchFromWorker({ pathname, env });

      expect(response.status).toBe(404);
      expect(await response.text()).toBe(NOT_FOUND_HTML);
      expect(response.headers.get('Cache-Control')).toBe(ASSET_CACHE_CONTROL);
      expectSecurityHeaders(response);
      expect(new URL((fetchAsset.mock.calls[0][0] as Request).url).pathname).toBe(pathname);
    });
  }
});

describe('a failure', () => {
  it('gives a navigation the page of a service unavailable, with a 503 status, at its address', async () => {
    const { env } = createEnv(request =>
      new URL(request.url).pathname === '/503' ? serveBuild(request) : failingAssets(request)
    );

    const response = await fetchFromWorker({
      pathname: '/s/7f3a9c',
      env,
      init: { headers: NAVIGATION_HEADERS }
    });

    expect(response.status).toBe(503);
    expect(await response.text()).toBe(SERVICE_UNAVAILABLE_HTML);
    expect(response.headers.get('Content-Type')).toBe(HTML_TYPE);
    expect(response.headers.get('Cache-Control')).toBe(SERVICE_UNAVAILABLE_CACHE_CONTROL);
    expect(response.headers.get('Location')).toBeNull();
    expectSecurityHeaders(response);
    expect(console.error).toHaveBeenCalledWith('GET /s/7f3a9c failed.', expect.any(Error));
  });

  it('asks the page of a service unavailable without the conditions of the browser', async () => {
    const { env, fetchAsset } = createEnv(request => {
      const isServiceUnavailablePage = new URL(request.url).pathname === '/503';

      return isServiceUnavailablePage ? serveBuild(request) : failingAssets(request);
    });

    const response = await fetchFromWorker({
      pathname: '/api/notes',
      env,
      init: { headers: { ...NAVIGATION_HEADERS, 'If-None-Match': '"503"' } }
    });
    const pageRequest = fetchAsset.mock.calls[1][0] as Request;

    expect(response.status).toBe(503);
    expect(pageRequest.method).toBe('GET');
    expect(pageRequest.headers.get('If-None-Match')).toBeNull();
  });

  it('gives any other request the 503 status alone, with the security headers', async () => {
    const { env, fetchAsset } = createEnv(failingAssets);

    const response = await fetchFromWorker({
      pathname: '/api/notes',
      env,
      init: { headers: DATA_HEADERS }
    });

    expect(response.status).toBe(503);
    expect(await response.text()).toBe('');
    expectSecurityHeaders(response);
    expect(fetchAsset).toHaveBeenCalledTimes(1);
  });

  it('gives a navigation the title of the page as text when that page fails too', async () => {
    const { env } = createEnv(failingAssets);

    const response = await fetchFromWorker({
      pathname: '/s/7f3a9c',
      env,
      init: { headers: NAVIGATION_HEADERS }
    });

    expect(response.status).toBe(503);
    expect(await response.text()).toBe(SERVICE_UNAVAILABLE_TEXT);
    expect(response.headers.get('Content-Type')).toBe('text/plain; charset=utf-8');
    expect(response.headers.get('Cache-Control')).toBe(SERVICE_UNAVAILABLE_CACHE_CONTROL);
    expectSecurityHeaders(response);
  });

  it('gives a navigation the title as text when the page answers with an error', async () => {
    const { env } = createEnv(request => {
      const isServiceUnavailablePage = new URL(request.url).pathname === '/503';

      return isServiceUnavailablePage
        ? new Response(NOT_FOUND_HTML, { status: 404 })
        : failingAssets(request);
    });

    const response = await fetchFromWorker({
      pathname: '/s/7f3a9c',
      env,
      init: { headers: NAVIGATION_HEADERS }
    });

    expect(response.status).toBe(503);
    expect(await response.text()).toBe(SERVICE_UNAVAILABLE_TEXT);
  });

  it('sends the page as HTML, even when the static assets give it no type', async () => {
    const { env } = createEnv(request => {
      const isServiceUnavailablePage = new URL(request.url).pathname === '/503';
      const untypedPage = new Response(new Blob([SERVICE_UNAVAILABLE_HTML]));

      untypedPage.headers.delete('Content-Type');

      return isServiceUnavailablePage ? untypedPage : failingAssets(request);
    });

    const response = await fetchFromWorker({
      pathname: '/s/7f3a9c',
      env,
      init: { headers: NAVIGATION_HEADERS }
    });

    expect(response.status).toBe(503);
    expect(response.headers.get('Content-Type')).toBe(HTML_TYPE);
    expect(await response.text()).toBe(SERVICE_UNAVAILABLE_HTML);
  });

  it('answers a rejected promise of the static assets as a thrown error', async () => {
    const { env } = createEnv(() => Promise.reject(new Error('The service timed out.')));

    const response = await fetchFromWorker({
      pathname: '/api/notes',
      env,
      init: { headers: DATA_HEADERS }
    });

    expect(response.status).toBe(503);
  });
});

describe('« Mon compte »', () => {
  it('gets the page of the app at /compte, with a 200 status and no cache', async () => {
    const { env } = createEnv();

    const response = await fetchFromWorker({
      pathname: '/compte',
      env,
      init: { headers: NAVIGATION_HEADERS }
    });

    expect(response.status).toBe(200);
    expect(await response.text()).toBe(INDEX_HTML);
    expect(response.headers.get('Cache-Control')).toBe(PAGE_CACHE_CONTROL);
    expectSecurityHeaders(response);
  });

  it('gets the 404 page under /compte/', async () => {
    const { env } = createEnv();

    const response = await fetchFromWorker({ pathname: '/compte/export', env });

    expect(response.status).toBe(404);
  });
});

describe('the accounts', () => {
  const AUTH_SECRETS = {
    BETTER_AUTH_SECRET: 'a-secret-of-the-tests-long-enough-for-better-auth',
    GITHUB_CLIENT_ID: 'github-id',
    GITHUB_CLIENT_SECRET: 'github-secret'
  };

  /** Bindings of a Worker whose accounts are on, on a database of the tests. */
  const createAccountsEnv = (database: DatabaseSync) => {
    const { env } = createEnv();

    return { ...env, ...AUTH_SECRETS, DB: database as unknown as D1Database } satisfies Env;
  };

  let database: DatabaseSync;

  beforeEach(() => {
    database = createTestDatabase();
  });

  afterEach(() => {
    if (database.isOpen) {
      database.close();
    }
  });

  it('answers with Better Auth, never cached, with the security headers', async () => {
    const response = await fetchFromWorker({
      pathname: '/api/auth/get-session',
      env: createAccountsEnv(database),
      init: { headers: DATA_HEADERS }
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toBeNull();
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expectSecurityHeaders(response);
  });

  it('answers a route Better Auth does not have with its 404', async () => {
    const response = await fetchFromWorker({
      pathname: '/api/auth/does-not-exist',
      env: createAccountsEnv(database),
      init: { headers: DATA_HEADERS }
    });

    expect(response.status).toBe(404);
  });

  it('answers 503 while the Worker has no secret, as a preview never given one', async () => {
    const { env, fetchAsset } = createEnv();

    const response = await fetchFromWorker({
      pathname: '/api/auth/get-session',
      env: { ...env, DB: database as unknown as D1Database },
      init: { headers: DATA_HEADERS }
    });

    expect(response.status).toBe(503);
    expect(await response.text()).toBe('');
    expectSecurityHeaders(response);
    expect(fetchAsset).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it('answers 503 while the Worker has no database', async () => {
    const { env } = createEnv();

    const response = await fetchFromWorker({
      pathname: '/api/auth/get-session',
      env: { ...env, ...AUTH_SECRETS },
      init: { headers: DATA_HEADERS }
    });

    expect(response.status).toBe(503);
  });

  it('gives a navigation the page of a service unavailable when the database fails', async () => {
    const env = createAccountsEnv(database);
    database.close();

    const response = await fetchFromWorker({
      pathname: '/api/auth/callback/github?code=the-code&state=the-state',
      env,
      init: { headers: NAVIGATION_HEADERS }
    });

    expect(response.status).toBe(503);
    expect(await response.text()).toBe(SERVICE_UNAVAILABLE_HTML);
    expectSecurityHeaders(response);
  });

  it('answers 503 to a request of data when the database fails, and says so in the logs', async () => {
    const env = createAccountsEnv(database);
    database.close();

    const response = await fetchFromWorker({
      pathname: '/api/auth/sign-in/social',
      env,
      init: {
        method: 'POST',
        headers: {
          ...DATA_HEADERS,
          Origin: SITE,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ provider: 'github', callbackURL: '/' })
      }
    });

    expect(response.status).toBe(503);
    expect(console.error).toHaveBeenCalledWith(
      'POST /api/auth/sign-in/social failed.',
      expect.any(Error)
    );
  });

  it('answers 503 when Better Auth answers with a failure of the server', async () => {
    vi.mocked(serveAuth).mockResolvedValueOnce(new Response('{}', { status: 500 }));

    const response = await fetchFromWorker({
      pathname: '/api/auth/get-session',
      env: createAccountsEnv(database),
      init: { headers: DATA_HEADERS }
    });

    expect(response.status).toBe(503);
    expect(await response.text()).toBe('');
    expect(console.error).toHaveBeenCalledWith('GET /api/auth/get-session failed with 500.');
  });

  it('passes on an answer just below the failures of the server', async () => {
    vi.mocked(serveAuth).mockResolvedValueOnce(new Response(null, { status: 499 }));

    const response = await fetchFromWorker({
      pathname: '/api/auth/get-session',
      env: createAccountsEnv(database),
      init: { headers: DATA_HEADERS }
    });

    expect(response.status).toBe(499);
  });

  it.each(['/api/history', '/api/history/export'])(
    'answers %s without a session with a 401, never cached, with the security headers',
    async pathname => {
      const response = await fetchFromWorker({
        pathname,
        env: createAccountsEnv(database),
        init: { headers: DATA_HEADERS }
      });

      expect(response.status).toBe(401);
      expect(response.headers.get('Cache-Control')).toBe('no-store');
      expectSecurityHeaders(response);
    }
  );

  it('answers the history with 503 while the accounts are off', async () => {
    const { env } = createEnv();

    const response = await fetchFromWorker({
      pathname: '/api/history',
      env,
      init: { headers: DATA_HEADERS }
    });

    expect(response.status).toBe(503);
    expectSecurityHeaders(response);
  });

  it('answers a path under the history that is not a route with the 404 page', async () => {
    const { env } = createEnv();

    const response = await fetchFromWorker({
      pathname: '/api/history/other',
      env: { ...env, ...AUTH_SECRETS, DB: database as unknown as D1Database },
      init: { headers: DATA_HEADERS }
    });

    expect(response.status).toBe(404);
  });
});
