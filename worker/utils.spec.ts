import { SECURITY_HEADERS } from './constants';
import {
  getSecurityHeaders,
  isAppRoute,
  isNavigation,
  withHeaders,
  withSecurityHeaders
} from './utils';

const SITE = 'https://calculator.issoufi.fr';

// The policy of public/_headers, and the security headers that the dev server keeps (#243).
const { 'Content-Security-Policy': POLICY, ...HEADERS_WITHOUT_POLICY } = SECURITY_HEADERS;

describe('isAppRoute', () => {
  it('takes the invitation to a session, with any identifier', () => {
    for (const pathname of ['/s/abc', '/s/7f3a9c0e1b2d4f6a8c0e1b2d4f6a8c0e', '/s/a-b_c.d']) {
      expect(isAppRoute(pathname), pathname).toBe(true);
    }
  });

  it('refuses an invitation without identifier, with more folders or with a trailing slash', () => {
    for (const pathname of ['/s', '/s/', '/s//', '/s/abc/', '/s/abc/more', '//s/abc']) {
      expect(isAppRoute(pathname), pathname).toBe(false);
    }
  });

  it('refuses the other paths of the Worker, the files of the site and an empty path', () => {
    for (const pathname of ['/', '', '/api/s/abc', '/session/abc', '/sw.js', '/S/abc', '/sx/abc']) {
      expect(isAppRoute(pathname), pathname).toBe(false);
    }
  });
});

describe('isNavigation', () => {
  const requestWith = (headers: Record<string, string>) =>
    new Request(`${SITE}/s/abc`, { headers });

  it('takes a request that a browser sends to open a page', () => {
    expect(isNavigation(requestWith({ 'Sec-Fetch-Mode': 'navigate' }))).toBe(true);
  });

  it('refuses the other fetch modes, even when they accept HTML', () => {
    for (const mode of ['cors', 'no-cors', 'same-origin', 'websocket', '']) {
      expect(isNavigation(requestWith({ 'Sec-Fetch-Mode': mode, Accept: 'text/html' })), mode).toBe(
        false
      );
    }
  });

  it('takes a request that accepts HTML when it gives no fetch mode', () => {
    expect(isNavigation(requestWith({ Accept: 'text/html,application/xhtml+xml,*/*;q=0.8' }))).toBe(
      true
    );
  });

  it('refuses a request without fetch mode that does not accept HTML', () => {
    expect(isNavigation(requestWith({ Accept: 'application/json' }))).toBe(false);
    expect(isNavigation(requestWith({}))).toBe(false);
  });
});

describe('withHeaders', () => {
  it('sets the headers, replacing those of the same name, and keeps the others', async () => {
    const response = new Response('body', {
      status: 404,
      statusText: 'Not Found',
      headers: { 'Content-Type': 'text/html', 'Cache-Control': 'max-age=60' }
    });

    const copy = withHeaders({ response, headers: { 'cache-control': 'no-cache', 'X-New': '1' } });

    expect(copy.status).toBe(404);
    expect(copy.statusText).toBe('Not Found');
    expect(copy.headers.get('Content-Type')).toBe('text/html');
    expect(copy.headers.get('Cache-Control')).toBe('no-cache');
    expect(copy.headers.get('X-New')).toBe('1');
    expect(await copy.text()).toBe('body');
  });

  it('copies a response whose headers cannot change, such as a fetched one', () => {
    const response = Response.redirect(`${SITE}/`, 307);

    const copy = withHeaders({ response, headers: { 'Cache-Control': 'no-cache' } });

    expect(copy.status).toBe(307);
    expect(copy.headers.get('Location')).toBe(`${SITE}/`);
    expect(copy.headers.get('Cache-Control')).toBe('no-cache');
  });

  it('keeps a response without body and changes nothing without headers', async () => {
    const copy = withHeaders({ response: new Response(null, { status: 204 }), headers: {} });

    expect(copy.status).toBe(204);
    expect(copy.body).toBeNull();
    expect([...copy.headers]).toEqual([]);
  });
});

describe('getSecurityHeaders', () => {
  it('gives every header of public/_headers, the whole policy included, to a build', () => {
    expect(getSecurityHeaders('production')).toEqual(SECURITY_HEADERS);
    expect(getSecurityHeaders('production')['Content-Security-Policy']).toBe(POLICY);
  });

  it('leaves the Content-Security-Policy out under the dev server, and keeps the others', () => {
    expect(getSecurityHeaders('development')).toEqual(HEADERS_WITHOUT_POLICY);
  });

  it('keeps the policy in any other mode, a missing, empty or near one included', () => {
    for (const mode of ['test', 'staging', 'Development', ' development', 'dev', '', undefined]) {
      expect(getSecurityHeaders(mode), String(mode)).toEqual(SECURITY_HEADERS);
    }
  });

  it('leaves the headers of public/_headers as they are', () => {
    getSecurityHeaders('development');

    expect(SECURITY_HEADERS['Content-Security-Policy']).toBe(POLICY);
  });
});

describe('withSecurityHeaders', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('sets each security header of public/_headers, over a looser value', () => {
    const response = new Response('', {
      headers: { 'Content-Security-Policy': "default-src *; script-src 'unsafe-inline'" }
    });

    const copy = withSecurityHeaders(response);

    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      expect(copy.headers.get(name), name).toBe(value);
    }
  });

  it('sets the whole policy in a build', () => {
    vi.stubEnv('MODE', 'production');

    const copy = withSecurityHeaders(new Response(''));

    for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
      expect(copy.headers.get(name), name).toBe(value);
    }
  });

  it('sets the other headers, but no policy, under the dev server', () => {
    vi.stubEnv('MODE', 'development');

    const copy = withSecurityHeaders(new Response(''));

    expect(copy.headers.get('Content-Security-Policy')).toBeNull();

    for (const [name, value] of Object.entries(HEADERS_WITHOUT_POLICY)) {
      expect(copy.headers.get(name), name).toBe(value);
    }
  });
});
