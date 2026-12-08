import { expect, test } from '@playwright/test';
import { SECURITY_HEADERS } from '../worker/constants';
import { CALCULATOR_NAME } from './constants';

// This spec runs against the dev server of Vite, `pnpm start`, in the project `dev-server` of
// playwright.config.js. There, Vite writes the preamble of React Refresh into the page as an
// inline script, which the Content-Security-Policy of the site would block: React would never
// start, and the page would stay blank (#243). The Worker leaves that policy out there only;
// e2e/headers.spec.ts checks that the build sends it whole.

// The policy, which the dev server leaves out, and the other security headers, which it keeps,
// named in lower case, as Playwright gives them.
const CONTENT_SECURITY_POLICY_HEADER = 'content-security-policy';
const HEADERS_WITHOUT_POLICY = Object.entries(SECURITY_HEADERS)
  .map(([name, value]) => [name.toLowerCase(), value])
  .filter(([name]) => name !== CONTENT_SECURITY_POLICY_HEADER);

// The script that the dev server writes into the page before the app, and the message that
// @vitejs/plugin-react logs when the policy blocked it.
const REFRESH_PREAMBLE = '/@react-refresh';
const MISSING_PREAMBLE_MESSAGE = "can't detect preamble";

// A calculation, and the result that shows once React handles the keys.
const TYPED_KEYS = '2+3*4=';
const EXPECTED_RESULT = '20';

test('starts React on the page of the dev server, and computes', async ({ page }) => {
  const consoleErrors: string[] = [];

  page.on('console', message => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
    }
  });
  page.on('pageerror', error => consoleErrors.push(error.message));

  const response = await page.goto('/');
  const result = page.getByRole('region', { name: CALCULATOR_NAME }).getByRole('status');

  expect(await response?.text(), 'the preamble of React Refresh').toContain(REFRESH_PREAMBLE);
  await expect(result).toBeVisible();

  await page.keyboard.type(TYPED_KEYS);

  await expect(result).toHaveText(EXPECTED_RESULT);
  expect(consoleErrors.join('\n')).not.toContain(MISSING_PREAMBLE_MESSAGE);
  expect(consoleErrors, 'the console errors').toEqual([]);
});

test('sends the security headers of the site but the Content-Security-Policy', async ({
  request
}) => {
  const response = await request.get('/');
  const headers = response.headers();

  expect(response.status()).toBe(200);
  expect(headers[CONTENT_SECURITY_POLICY_HEADER]).toBeUndefined();
  expect(HEADERS_WITHOUT_POLICY).toHaveLength(Object.keys(SECURITY_HEADERS).length - 1);

  for (const [name, value] of HEADERS_WITHOUT_POLICY) {
    expect(headers[name], name).toBe(value);
  }
});
