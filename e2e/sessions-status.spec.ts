import { expect, test, type APIResponse } from '@playwright/test';
import { SECURITY_HEADERS } from '../worker/constants';
import { SESSIONS_STATUS_PATH } from '../worker/session/constants';

// The route that the uptime monitor of the sessions requests (#286), through the Worker and the
// Durable Object of the session made of zeros, which `vite preview` runs as Cloudflare does. A
// WebSocket that the Worker refuses, such as one to that session, stops the local server of
// Miniflare (#287), so these tests send plain HTTP requests only.

// The status of a route that a request should not use, of a session that is not that of the
// monitor, and the title of the 404 page.
const METHOD_NOT_ALLOWED_STATUS = 405;
const NOT_FOUND_STATUS = 404;
const NOT_FOUND_TITLE = '<title>Page introuvable | Calculatrice</title>';

// Checks that a response carries the security headers of `_headers`, the Worker producing it.
const expectSecurityHeaders = (response: APIResponse) => {
  const headers = response.headers();

  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    expect(headers[name.toLowerCase()], `the ${name} header`).toBe(value);
  }
};

test('says that the sessions run with a 200 status, every time it is asked', async ({
  request
}) => {
  for (const attempt of [1, 2]) {
    const response = await request.get(SESSIONS_STATUS_PATH);

    expect(response.status(), `attempt ${attempt}`).toBe(200);
    expect(await response.text()).toBe('');
    expect(response.headers()['cache-control']).toBe('no-store');
    expectSecurityHeaders(response);
  }
});

test('answers HEAD as GET', async ({ request }) => {
  const response = await request.head(SESSIONS_STATUS_PATH);

  expect(response.status()).toBe(200);
});

test('refuses another method with a 405 status', async ({ request }) => {
  const response = await request.post(SESSIONS_STATUS_PATH);

  expect(response.status()).toBe(METHOD_NOT_ALLOWED_STATUS);
  expect(response.headers().allow).toBe('GET, HEAD');
  expectSecurityHeaders(response);
});

for (const pathname of ['/session/q7Hk2Lm9Xa4TbN8vRc3PwE/status', `${SESSIONS_STATUS_PATH}/`]) {
  test(`answers ${pathname} with the 404 page`, async ({ request }) => {
    const response = await request.get(pathname);

    expect(response.status()).toBe(NOT_FOUND_STATUS);
    expect(await response.text()).toContain(NOT_FOUND_TITLE);
  });
}
