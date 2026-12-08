import { SECURITY_HEADERS } from '../constants';
import type { Env } from '../types';
import { MONITOR_SESSION_ID, SESSIONS_STATUS_PATH } from './constants';
import { isSessionsStatusPath, serveSessionsStatus } from './status';

const SITE = 'https://calculator.issoufi.fr';
const STATUS_URL = `${SITE}${SESSIONS_STATUS_PATH}`;

/** Bindings whose sessions read their storage as `checkStorage` does, and record their names. */
const createEnv = (checkStorage = vi.fn(async () => undefined)) => {
  const fetchSession = vi.fn(async () => new Response('session'));
  const getByName = vi.fn(() => ({ checkStorage, fetch: fetchSession }));

  return { env: { SESSIONS: { getByName } } as unknown as Env, getByName, checkStorage };
};

const expectSecurityHeaders = (response: Response) => {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    expect(response.headers.get(name), name).toBe(value);
  }
};

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('isSessionsStatusPath', () => {
  it('knows the path of the uptime monitor, made of zeros', () => {
    expect(isSessionsStatusPath('/session/0000000000000000000000/status')).toBe(true);
  });

  it.each([
    ['the status of another session', '/session/q7Hk2Lm9Xa4TbN8vRc3PwE/status'],
    ['one zero too few', '/session/000000000000000000000/status'],
    ['one zero too many', '/session/00000000000000000000000/status'],
    ['a trailing slash', `${SESSIONS_STATUS_PATH}/`],
    ['a folder after the status', `${SESSIONS_STATUS_PATH}/more`],
    ['another case', SESSIONS_STATUS_PATH.toUpperCase()],
    ['the WebSocket of its session', `/session/${MONITOR_SESSION_ID}`],
    ['the status without a session', '/session/status'],
    ['the page of the app', '/'],
    ['an empty path', '']
  ])('refuses %s', (_, pathname) => {
    expect(isSessionsStatusPath(pathname)).toBe(false);
  });
});

describe('serveSessionsStatus', () => {
  it.each(['GET', 'HEAD'])(
    'answers %s with a 200 status once the session of the monitor reads its storage',
    async method => {
      const { env, getByName, checkStorage } = createEnv();

      const response = await serveSessionsStatus({
        request: new Request(STATUS_URL, { method }),
        env
      });

      expect(response.status).toBe(200);
      expect(await response.text()).toBe('');
      expect(response.headers.get('Cache-Control')).toBe('no-store');
      expectSecurityHeaders(response);
      expect(getByName).toHaveBeenCalledExactlyOnceWith(MONITOR_SESSION_ID);
      expect(checkStorage).toHaveBeenCalledOnce();
    }
  );

  it('reads the session of the monitor whatever the query of the request', async () => {
    const { env, getByName } = createEnv();

    const response = await serveSessionsStatus({
      request: new Request(`${STATUS_URL}?id=q7Hk2Lm9Xa4TbN8vRc3PwE`),
      env
    });

    expect(response.status).toBe(200);
    expect(getByName).toHaveBeenCalledExactlyOnceWith(MONITOR_SESSION_ID);
  });

  it('opens no WebSocket, even when the request asks for one', async () => {
    const { env } = createEnv();

    const response = await serveSessionsStatus({
      request: new Request(STATUS_URL, { headers: { Upgrade: 'websocket' } }),
      env
    });

    expect(response.status).toBe(200);
    expect(response.webSocket ?? null).toBeNull();
  });

  it.each(['POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'])(
    'refuses %s with a 405 status without reaching the session',
    async method => {
      const { env, getByName } = createEnv();

      const response = await serveSessionsStatus({
        request: new Request(STATUS_URL, { method }),
        env
      });

      expect(response.status).toBe(405);
      expect(response.headers.get('Allow')).toBe('GET, HEAD');
      expect(response.headers.get('Cache-Control')).toBe('no-store');
      expectSecurityHeaders(response);
      expect(getByName).not.toHaveBeenCalled();
    }
  );

  it('answers a 503 status when the session cannot read its storage', async () => {
    const failure = new Error('Exceeded allowed rows read in Durable Objects free tier.');
    const { env } = createEnv(vi.fn().mockRejectedValue(failure));

    const response = await serveSessionsStatus({ request: new Request(STATUS_URL), env });

    expect(response.status).toBe(503);
    expect(await response.text()).toBe('');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expectSecurityHeaders(response);
    expect(console.error).toHaveBeenCalledWith(
      'The Durable Object of the uptime monitor could not be read.',
      failure
    );
  });

  it('answers a 503 status when the session cannot even be named', async () => {
    const failure = new Error('The namespace failed.');
    const env = {
      SESSIONS: {
        getByName: () => {
          throw failure;
        }
      }
    } as unknown as Env;

    const response = await serveSessionsStatus({ request: new Request(STATUS_URL), env });

    expect(response.status).toBe(503);
    expect(console.error).toHaveBeenCalledWith(
      'The Durable Object of the uptime monitor could not be read.',
      failure
    );
  });
});
