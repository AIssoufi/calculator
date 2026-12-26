import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { PAGE_CACHE_CONTROL, SECURITY_HEADERS } from '../worker/constants';
import {
  NESTED_UNKNOWN_PATH,
  NOT_FOUND_PATH,
  ENGLISH_PRIVACY_PATH,
  PRIVACY_PATH,
  SERVICE_UNAVAILABLE_PATH
} from './constants';

// The headers file of the static assets, which the build copies from public/. Cloudflare keeps it
// private, so the tests read the source, and check that the site sends what it says.
const HEADERS_FILE = path.resolve(import.meta.dirname, '..', 'public', '_headers');

// The rule of `_headers` that matches every path, the one of the page, and the headers they set.
const EVERY_PATH_PATTERN = '/*';
const PAGE_PATTERN = '/';
const CACHE_CONTROL_HEADER = 'cache-control';
const CONTENT_SECURITY_POLICY_HEADER = 'content-security-policy';
const PERMISSIONS_POLICY_HEADER = 'permissions-policy';
const STRICT_TRANSPORT_SECURITY_HEADER = 'strict-transport-security';
const CONTENT_TYPE_OPTIONS_HEADER = 'x-content-type-options';
const REFERRER_POLICY_HEADER = 'referrer-policy';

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

// The headers that Cloudflare Pages added by itself, which the Worker sends only when `_headers`
// sets them (#226): no file of another type runs as a script or a stylesheet, and another site
// gets the origin of the page only, never its path nor the shared calculation of its query.
const CONTENT_TYPE_OPTIONS = 'nosniff';
const REFERRER_POLICY = 'strict-origin-when-cross-origin';

// The page of the app, and a route of the app that has no file, which the Worker answers with it
// (decision 0015): an invitation link, whose identifier the page finds invalid without a connection.
const INDEX_PATH = '/';
const APP_ROUTE_PATH = '/s/7f3a9c0e1b2d4f6a';

// The paths that the code of the Worker answers before any file, with no feature behind them yet:
// it gives them the 404 page of the static assets.
const WORKER_NOT_FOUND_PATHS = ['/api/notes', '/session/7f3a9c0e1b2d4f6a', '/s/7f3a9c/more'];
const NOT_FOUND_STATUS = 404;

// A file of the build that the static assets serve with the headers of `_headers`.
const MANIFEST_PATH = '/manifest.json';

// The hashed script that the page loads, which Vite names after its entry.
const HASHED_SCRIPT_PATTERN = /\/assets\/index-[\w-]+\.js/;

// How long the service worker may take to cache the build and control the page.
const CONTROL_TIMEOUT_MS = 15_000;

// The static pages, as `vite preview` serves their files, and a rule of their stylesheet: only
// the stylesheet lays an error page out as a grid, and the privacy policy as a column.
const ERROR_PAGE_DISPLAY = 'grid';
const STATIC_PAGES = [
  { pathname: NOT_FOUND_PATH, display: ERROR_PAGE_DISPLAY },
  { pathname: SERVICE_UNAVAILABLE_PATH, display: ERROR_PAGE_DISPLAY },
  { pathname: PRIVACY_PATH, display: 'flex' },
  { pathname: ENGLISH_PRIVACY_PATH, display: 'flex' }
];

// The example of "How it computes" in docs/engine.md, as the smoke tests type it.
const TYPED_KEYS = '2+3*4=';
const EXPECTED_RESULT = '20';

// Start of the console error that the page logs for each violation of the policy.
const VIOLATION_MESSAGE = 'Content-Security-Policy violation:';

/** Header values of a response, by lower-case name. */
type HeaderValues = Record<string, string>;

interface OpenUnderHeadersParams {
  /** The page of the test. */
  page: Page;
  /** Path to open. */
  pathname: string;
}

// Reads the headers that `_headers` sets, by path pattern. A line that starts with a space or a
// tab holds a header of the path pattern above it, and a line that starts with `#` is a comment. A
// pattern written twice keeps the headers of both rules, as Cloudflare applies both. A header
// written twice keeps its last value here, where Cloudflare joins both values with a comma.
const readHeadersByPattern = async () => {
  const headersByPattern = new Map<string, HeaderValues>();
  let patternHeaders: HeaderValues = {};

  for (const line of (await readFile(HEADERS_FILE, 'utf8')).split('\n')) {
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

  return headersByPattern;
};

// Reads the headers that `_headers` sets on every path: the security headers.
const readEveryPathHeaders = async () =>
  (await readHeadersByPattern()).get(EVERY_PATH_PATTERN) ?? {};

// Checks that a response carries each header, with its value.
const expectHeaders = ({ actual, expected }: { actual: HeaderValues; expected: HeaderValues }) => {
  for (const [name, value] of Object.entries(expected)) {
    expect(actual[name], `the ${name} header`).toBe(value);
  }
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

// Opens a path, checks that the site sent it with the security headers of `_headers`, and returns
// its response, with the list that collects the console errors of the page. The page logs each violation of the
// policy from the standard `securitypolicyviolation` event, rather than rely on the message that
// Chromium logs for it.
const openUnderHeaders = async ({ page, pathname }: OpenUnderHeadersParams) => {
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

  const response = await page.goto(pathname);

  expect(response, `the answer to ${pathname}`).not.toBeNull();
  expectHeaders({ actual: response?.headers() ?? {}, expected: await readEveryPathHeaders() });

  return { response, consoleErrors };
};

test('sends the security headers on every path', async () => {
  const headers = await readEveryPathHeaders();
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

  expect(headers[CONTENT_TYPE_OPTIONS_HEADER], 'the X-Content-Type-Options header').toBe(
    CONTENT_TYPE_OPTIONS
  );
  expect(headers[REFERRER_POLICY_HEADER], 'the Referrer-Policy header').toBe(REFERRER_POLICY);
});

test('allows the styles of the site only, none inline nor by its hash', async () => {
  const headers = await readEveryPathHeaders();
  const directives = parseDirectives(headers[CONTENT_SECURITY_POLICY_HEADER]);
  const styleSources = directives.get(STYLE_DIRECTIVE) ?? directives.get(DEFAULT_DIRECTIVE);

  expect(styleSources, `the ${STYLE_DIRECTIVE} of the policy`).toEqual(SITE_SOURCES);
});

for (const { pathname } of STATIC_PAGES) {
  test(`keeps every style of ${pathname} in its stylesheet`, async ({ page }) => {
    await page.goto(pathname);

    await expect(page.locator('style'), 'the style blocks').toHaveCount(0);
    await expect(page.locator('[style]'), 'the style attributes').toHaveCount(0);
  });
}

test('sets on the responses of the Worker the headers of _headers', async () => {
  const headersByPattern = await readHeadersByPattern();
  const workerHeaders = Object.fromEntries(
    Object.entries(SECURITY_HEADERS).map(([name, value]) => [name.toLowerCase(), value])
  );

  expect(workerHeaders, 'the security headers of worker/constants.ts').toEqual(
    headersByPattern.get(EVERY_PATH_PATTERN)
  );
  expect(PAGE_CACHE_CONTROL, 'the cache of the page in worker/constants.ts').toBe(
    headersByPattern.get(PAGE_PATTERN)?.[CACHE_CONTROL_HEADER]
  );
});

test('serves the files of the build with the headers of _headers', async ({ request }) => {
  const headersByPattern = await readHeadersByPattern();
  const hashedScriptPath = (await (await request.get(INDEX_PATH)).text()).match(
    HASHED_SCRIPT_PATTERN
  )?.[0];

  expect(hashedScriptPath, 'the hashed script of the page').toBeDefined();

  for (const pathname of [
    INDEX_PATH,
    MANIFEST_PATH,
    hashedScriptPath ?? '',
    NOT_FOUND_PATH,
    NESTED_UNKNOWN_PATH
  ]) {
    const response = await request.get(pathname);

    expectHeaders({
      actual: response.headers(),
      expected: headersByPattern.get(EVERY_PATH_PATTERN) ?? {}
    });
  }

  expect((await request.get(INDEX_PATH)).headers()[CACHE_CONTROL_HEADER]).toBe(
    headersByPattern.get(PAGE_PATTERN)?.[CACHE_CONTROL_HEADER]
  );
  expect((await request.get(NESTED_UNKNOWN_PATH)).status()).toBe(NOT_FOUND_STATUS);
});

test('answers an app route with the page of the app, its headers and a 200 status', async ({
  page
}) => {
  const { response, consoleErrors } = await openUnderHeaders({ page, pathname: APP_ROUTE_PATH });

  expect(response?.status()).toBe(200);
  expect(response?.headers()[CACHE_CONTROL_HEADER]).toBe(PAGE_CACHE_CONTROL);
  await expect(page).toHaveTitle('Calculatrice');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cette session n’existe plus');
  expect(consoleErrors, 'the console errors').toEqual([]);
});

for (const pathname of WORKER_NOT_FOUND_PATHS) {
  test(`answers ${pathname} with the 404 page and the security headers`, async ({ request }) => {
    const response = await request.get(pathname);

    expect(response.status()).toBe(NOT_FOUND_STATUS);
    expect(await response.text()).toContain('<title>Page introuvable | Calculatrice</title>');
    expectHeaders({ actual: response.headers(), expected: await readEveryPathHeaders() });
  });
}

test('runs the calculator under these headers', async ({ page }) => {
  const { consoleErrors } = await openUnderHeaders({ page, pathname: INDEX_PATH });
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
  test('registers the service worker under these headers', async ({ page }) => {
    // The app reports a refused registration with a warning, which names the cause.
    const consoleWarnings: string[] = [];

    page.on('console', message => {
      if (message.type() === 'warning') {
        consoleWarnings.push(message.text());
      }
    });

    // The policy of the page is the one that applies to `register`.
    const { consoleErrors } = await openUnderHeaders({ page, pathname: INDEX_PATH });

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

for (const { pathname, display } of STATIC_PAGES) {
  test(`styles ${pathname} under these headers`, async ({ page }) => {
    const { consoleErrors } = await openUnderHeaders({ page, pathname });

    await expect(page.locator('body')).toHaveCSS('display', display);
    await page.evaluate(() => document.fonts.ready);
    expect(consoleErrors, 'the console errors').toEqual([]);
  });
}
