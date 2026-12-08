import { SECURITY_HEADERS } from '../constants';
import type { Env } from '../types';
import { connectToSession, getSessionId } from './connect';

const SESSION_ID = 'q7Hk2Lm9Xa4TbN8vRc3PwE';
const SITE = 'https://calculator.issoufi.fr';
const SESSION_URL = `${SITE}/session/${SESSION_ID}`;

/** Bindings whose sessions answer each request with a 200 status, and record their names. */
const createEnv = () => {
  const fetchSession = vi.fn(async () => new Response('session'));
  const getByName = vi.fn(() => ({ fetch: fetchSession }));

  return { env: { SESSIONS: { getByName } } as unknown as Env, getByName, fetchSession };
};

describe('getSessionId', () => {
  it('reads the identifier of a session from the path of its WebSocket', () => {
    expect(getSessionId(`/session/${SESSION_ID}`)).toBe(SESSION_ID);
  });

  it.each([
    ['a short identifier', '/session/7f3a9c'],
    ['an identifier one character too long', `/session/${SESSION_ID}x`],
    ['a folder after the identifier', `/session/${SESSION_ID}/more`],
    ['a trailing slash', `/session/${SESSION_ID}/`],
    ['no identifier', '/session/'],
    ['the path of the invitation', `/s/${SESSION_ID}`],
    ['the API', `/api/${SESSION_ID}`],
    ['the page of the app', '/'],
    ['an empty path', '']
  ])('reads none from %s', (_, pathname) => {
    expect(getSessionId(pathname)).toBeNull();
  });
});

describe('connectToSession', () => {
  it('hands a WebSocket of the site to the Durable Object named by the session', async () => {
    const { env, getByName, fetchSession } = createEnv();
    const request = new Request(SESSION_URL, { headers: { Upgrade: 'websocket', Origin: SITE } });

    const response = await connectToSession({ request, env, sessionId: SESSION_ID });

    expect(await response.text()).toBe('session');
    expect(getByName).toHaveBeenCalledWith(SESSION_ID);
    expect(fetchSession).toHaveBeenCalledWith(request);
  });

  it('accepts the header in another case, and a client that sends no origin', async () => {
    const { env, fetchSession } = createEnv();
    const request = new Request(SESSION_URL, { headers: { Upgrade: 'WebSocket' } });

    await connectToSession({ request, env, sessionId: SESSION_ID });

    expect(fetchSession).toHaveBeenCalledTimes(1);
  });

  it('refuses a request that does not open a WebSocket, with the security headers', async () => {
    const { env, getByName } = createEnv();

    const response = await connectToSession({
      request: new Request(SESSION_URL),
      env,
      sessionId: SESSION_ID
    });

    expect(response.status).toBe(426);
    expect(response.headers.get('Upgrade')).toBe('websocket');
    expect(response.headers.get('Content-Security-Policy')).toBe(
      SECURITY_HEADERS['Content-Security-Policy']
    );
    expect(getByName).not.toHaveBeenCalled();
  });

  it.each([
    ['another site', 'https://evil.example'],
    ['another subdomain', 'https://www.calculator.issoufi.fr'],
    ['the site over HTTP', 'http://calculator.issoufi.fr'],
    ['an opaque origin', 'null']
  ])('refuses a WebSocket opened by %s', async (_, origin) => {
    const { env, getByName } = createEnv();
    const request = new Request(SESSION_URL, { headers: { Upgrade: 'websocket', Origin: origin } });

    const response = await connectToSession({ request, env, sessionId: SESSION_ID });

    expect(response.status).toBe(403);
    expect(response.headers.get('Strict-Transport-Security')).toBe(
      SECURITY_HEADERS['Strict-Transport-Security']
    );
    expect(getByName).not.toHaveBeenCalled();
  });
});
