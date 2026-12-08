import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { NOT_FOUND_PATH, SERVICE_UNAVAILABLE_PATH } from './constants';

// The headers file of Cloudflare Pages. Pages keeps it private, but `vite preview` serves it with
// the other files of the build, so the tests read the file that a deployment applies.
const HEADERS_FILE_PATH = '/_headers';

// The rule of `_headers` that matches every path, and the security headers it sets.
const EVERY_PATH_PATTERN = '/*';
const CONTENT_SECURITY_POLICY_HEADER = 'content-security-policy';
const PERMISSIONS_POLICY_HEADER = 'permissions-policy';
const STRICT_TRANSPORT_SECURITY_HEADER = 'strict-transport-security';

// The directives that keep the page to the files of the site, and its scripts from writing strings
// into it as HTML or code, with their only source.
const REQUIRED_DIRECTIVES = {
  'default-src': ["'self'"],
  'base-uri': ["'none'"],
  'form-action': ["'none'"],
  'frame-ancestors': ["'none'"],
  'require-trusted-types-for': ["'script'"]
};

// Sources that would let an injected script or style run.
const UNSAFE_SOURCES = ["'unsafe-inline'", "'unsafe-eval'"];

// The directive of the styles, and the one it falls back to when the policy leaves it out. The
// site and the error pages load every style from a stylesheet of the site: the policy allows
// neither an inline style nor any style by its hash.
const STYLE_DIRECTIVE = 'style-src';
const DEFAULT_DIRECTIVE = 'default-src';
const SITE_SOURCES = ["'self'"];

// HSTS for a year, in seconds.
const STRICT_TRANSPORT_SECURITY = 'max-age=31536000';

// The browser features that the page never uses, turned off for it and for any frame.
const DISABLED_FEATURES = ['camera=()', 'microphone=()', 'geolocation=()'];

// The page of the app.
const INDEX_PATH = '/';

// How long the service worker may take to cache the build and control the page.
const CONTROL_TIMEOUT_MS = 15_000;

// The static error pages, as `vite preview` serves their files, and a rule of their stylesheet:
// only the stylesheet lays the page out as a grid.
const ERROR_PAGE_PATHS = [NOT_FOUND_PATH, SERVICE_UNAVAILABLE_PATH];
const ERROR_PAGE_DISPLAY = 'grid';

// The example of "How it computes" in docs/engine.md, as the smoke tests type it.
const TYPED_KEYS = '2+3*4=';
const EXPECTED_RESULT = '20';

// Start of the console error that the page logs for each violation of the policy.
const VIOLATION_MESSAGE = 'Content-Security-Policy violation:';

/** Header values of a response, by lower-case name. */
type HeaderValues = Record<string, string>;

interface OpenWithHeadersParams {
  /** The page of the test. */
  page: Page;
  /** Path to open. */
  pathname: string;
  /** Headers added to every response. */
  headers: HeaderValues;
  /**
   * The requests that get the headers, as `page.route` matches them.
   *
   * @default every request of the page
   */
  routedUrls?: string | ((url: URL) => boolean);
}

// Reads the headers that `_headers` sets on every path. A line that starts with a space or a tab
// holds a header of the path pattern above it, and a line that starts with `#` is a comment. A
// pattern written twice keeps the headers of both rules, as Cloudflare Pages applies both. A
// header written twice keeps its last value here, where Pages joins both values with a comma.
const readEveryPathHeaders = async (request: APIRequestContext) => {
  const response = await request.get(HEADERS_FILE_PATH);

  expect(response.ok(), `${HEADERS_FILE_PATH} is in the build`).toBe(true);

  const headersByPattern = new Map<string, HeaderValues>();
  let patternHeaders: HeaderValues = {};

  for (const line of (await response.text()).split('\n')) {
    const trimmedLine = line.trim();
    const isBlankOrComment = trimmedLine === '' || trimmedLine.startsWith('#');
    const isHeader = /^\s/.test(line);

    if (isBlankOrComment) {
      continue;
    }

    if (!isHeader) {
      patternHeaders = headersByPattern.get(trimmedLine) ?? {};
      headersByPattern.set(trimmedLine, patternHeaders);
      continue;
    }

    const [name, ...valueParts] = trimmedLine.split(':');

    patternHeaders[name.trim().toLowerCase()] = valueParts.join(':').trim();
  }

  return headersByPattern.get(EVERY_PATH_PATTERN) ?? {};
};

// Splits a Content-Security-Policy into its directives, each with its sources.
const parseDirectives = (policy = '') =>
  new Map(
    policy
      .split(';')
      .map(directive => directive.trim())
      .filter(Boolean)
      .map((directive): [string, string[]] => {
        const [name, ...sources] = directive.split(/\s+/);

        return [name, sources];
      })
  );

// Opens a path with the headers added to every response, as Cloudflare Pages sends them, and
// returns the list that collects the console errors of the page. The page logs each violation of
// the policy from the standard `securitypolicyviolation` event, rather than rely on the message
// that Chromium logs for it.
const openWithHeaders = async ({
  page,
  pathname,
  headers,
  routedUrls = '**/*'
}: OpenWithHeadersParams) => {
  const consoleErrors: string[] = [];

  page.on('console', message => {
    if (message.type() === 'error') {
      consoleErrors.push(message.text());
    }
  });
  page.on('pageerror', error => consoleErrors.push(error.message));
  await page.addInitScript(violationMessage => {
    document.addEventListener('securitypolicyviolation', event =>
      console.error(`${violationMessage} ${event.violatedDirective} blocks ${event.blockedURI}`)
    );
  }, VIOLATION_MESSAGE);
  await page.route(routedUrls, async route => {
    const response = await route.fetch();

    await route.fulfill({ response, headers: { ...response.headers(), ...headers } });
  });
  await page.goto(pathname);

  return consoleErrors;
};

test('sends the security headers on every path', async ({ request }) => {
  const headers = await readEveryPathHeaders(request);
  const directives = parseDirectives(headers[CONTENT_SECURITY_POLICY_HEADER]);
  const sources = [...directives.values()].flat();
  const disabledFeatures = (headers[PERMISSIONS_POLICY_HEADER] ?? '')
    .split(',')
    .map(feature => feature.trim());

  for (const [name, expectedSources] of Object.entries(REQUIRED_DIRECTIVES)) {
    expect(directives.get(name), `the ${name} of the policy`).toEqual(expectedSources);
  }

  for (const unsafeSource of UNSAFE_SOURCES) {
    expect(sources, 'the sources of the policy').not.toContain(unsafeSource);
  }

  expect(headers[STRICT_TRANSPORT_SECURITY_HEADER], 'the HSTS header').toBe(
    STRICT_TRANSPORT_SECURITY
  );

  for (const feature of DISABLED_FEATURES) {
    expect(disabledFeatures, 'the features of the Permissions-Policy').toContain(feature);
  }
});

test('allows the styles of the site only, none inline nor by its hash', async ({ request }) => {
  const headers = await readEveryPathHeaders(request);
  const directives = parseDirectives(headers[CONTENT_SECURITY_POLICY_HEADER]);
  const styleSources = directives.get(STYLE_DIRECTIVE) ?? directives.get(DEFAULT_DIRECTIVE);

  expect(styleSources, `the ${STYLE_DIRECTIVE} of the policy`).toEqual(SITE_SOURCES);
});

for (const pathname of ERROR_PAGE_PATHS) {
  test(`keeps every style of ${pathname} in its stylesheet`, async ({ page }) => {
    await page.goto(pathname);

    await expect(page.locator('style'), 'the style blocks').toHaveCount(0);
    await expect(page.locator('[style]'), 'the style attributes').toHaveCount(0);
  });
}

test('runs the calculator under these headers', async ({ page, request }) => {
  const headers = await readEveryPathHeaders(request);
  const consoleErrors = await openWithHeaders({ page, pathname: '/', headers });
  const calculatorScreen = page.getByRole('status');

  // The keys listen to the keyboard once React has rendered the screen (see #36).
  await expect(calculatorScreen).toBeVisible();
  await page.keyboard.type(TYPED_KEYS);

  await expect(calculatorScreen).toHaveText(EXPECTED_RESULT);
  expect(consoleErrors, 'the console errors').toEqual([]);
});

test.describe('with service workers', () => {
  // The other tests block them (playwright.config.js).
  test.use({ serviceWorkers: 'allow' });

  // Trusted Types make `register` refuse a string: the app gives it a script URL of its policy.
  test('registers the service worker under these headers', async ({ page, request }) => {
    // The app reports a refused registration with a warning, which names the cause.
    const consoleWarnings: string[] = [];

    page.on('console', message => {
      if (message.type() === 'warning') {
        consoleWarnings.push(message.text());
      }
    });

    const headers = await readEveryPathHeaders(request);
    // The policy of the page is the one that applies to `register`. A route on the other files
    // would race with the worker, which answers them once it controls the page.
    const consoleErrors = await openWithHeaders({
      page,
      pathname: INDEX_PATH,
      headers,
      routedUrls: url => url.pathname === INDEX_PATH
    });

    await expect(async () => {
      const isControlled = await page.evaluate(() => navigator.serviceWorker.controller !== null);

      expect(
        isControlled,
        `the control of the page, warnings: ${consoleWarnings.join(' | ')}`
      ).toBe(true);
    }).toPass({ timeout: CONTROL_TIMEOUT_MS });
    expect(consoleErrors, 'the console errors').toEqual([]);
  });
});

for (const pathname of ERROR_PAGE_PATHS) {
  test(`styles ${pathname} under these headers`, async ({ page, request }) => {
    const headers = await readEveryPathHeaders(request);
    const consoleErrors = await openWithHeaders({ page, pathname, headers });

    await expect(page.locator('body')).toHaveCSS('display', ERROR_PAGE_DISPLAY);
    await page.evaluate(() => document.fonts.ready);
    expect(consoleErrors, 'the console errors').toEqual([]);
  });
}
