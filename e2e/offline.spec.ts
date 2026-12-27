import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { preview } from 'vite';
import {
  CALCULATOR_NAME,
  ENGLISH_CALCULATOR_NAME,
  ENGLISH_LOCALE,
  FRENCH_LOCALE,
  RESULT_SELECTOR,
  SHARED_CARD_NAME,
  SHARED_VAT_ADDRESS
} from './constants';
import { getDemoGuide, openDemoFromInviter, openSettingsPanel } from './utils';

// This spec checks the service worker of the build (scripts/service-worker/): once a page has
// loaded, the installed app opens and works without a network, and a new deployment replaces the
// cached app on the next visit. The other specs block service workers (playwright.config.js).
test.use({ serviceWorkers: 'allow' });

// The example of "How it computes" in docs/engine.md: evaluated from left to right, it gives 20.
const TYPED_KEYS = '2+3*4=';
const EXPECTED_RESULT = '20';

// A calculation whose result shows both separators, as a page in English writes them.
const ENGLISH_TYPED_KEYS = '1250.75*2=';
const ENGLISH_EXPECTED_RESULT = '2,501.5';

// The choice of English in the Settings panel.
const ENGLISH_NAME = 'English';

// The button that explains that result, and the title of its explanation.
const EXPLANATION_BUTTON_NAME = 'Pourquoi ce résultat ?';
const EXPLANATION_TITLE = 'Pourquoi 20 ?';

// The result of the calculation of the shared link of the Share mockup, 1250 × 12 %.
const SHARED_RESULT = '150';

// The first result of the demonstration of a session, 48 + 36.
const DEMO_RESULT = '84';

// Start of the names of the caches of the service worker, then the version of a deployment.
const CACHE_NAME_PATTERN = /^calculator-precache-[\da-f]{16}$/;

// The build that `pnpm test:e2e` makes before the tests, and the files that a deployment changes.
const BUILD_DIRECTORY = path.resolve(import.meta.dirname, '..', 'build');
const INDEX_FILE = 'index.html';
const SERVICE_WORKER_FILE = 'sw.js';

// The title of the page, and the title of the page of a later deployment.
const PAGE_TITLE = 'Calculatrice';
const NEXT_PAGE_TITLE = 'Calculatrice, nouvelle version';

// The cache of a later deployment: its worker differs from the built one by this name only, as
// the build writes another name whenever a cached file changes.
const NEXT_CACHE_NAME = 'calculator-precache-0000000000000000';

// The error of every request that reaches the network while the network is cut.
const NETWORK_CUT_ERROR = 'internetdisconnected';

/** Parameters of {@link Deployment.replaceInFile}. */
interface ReplaceInFileParams {
  /** Path of the file from the root of the deployment. */
  filePath: string;
  /** The text of the file to replace. */
  searched: string;
  /** The text that replaces it. */
  replacement: string;
}

/** Parameters of {@link openControlledApp}. */
interface OpenControlledAppParams {
  /** The page of the test. */
  page: Page;
  /**
   * Address of the page to open.
   *
   * @default the root of the site of the tests
   */
  url?: string;
}

/** A copy of the build served on a port of its own, which a test can deploy again. */
interface Deployment {
  /** Address of the site, such as `http://localhost:53421/`. */
  url: string;
  /** Changes a file of the site, as a new deployment does. */
  replaceInFile: (params: ReplaceInFileParams) => Promise<void>;
  /** Stops the server and deletes the copy. */
  close: () => Promise<void>;
}

// Serves a copy of the build with `vite preview` on a free port, so that a test changes its files
// without changing the site of the other tests.
const startDeployment = async (): Promise<Deployment> => {
  const directory = await mkdtemp(path.join(tmpdir(), 'calculator-deployment-'));

  await cp(BUILD_DIRECTORY, directory, { recursive: true });

  const server = await preview({
    configFile: false,
    logLevel: 'silent',
    root: directory,
    build: { outDir: directory },
    preview: { port: 0, strictPort: true }
  });
  const url = server.resolvedUrls?.local[0];

  if (!url) {
    throw new Error('vite preview gave no local address for the copy of the build.');
  }

  return {
    url,
    replaceInFile: async ({ filePath, searched, replacement }) => {
      const absolutePath = path.join(directory, filePath);
      const content = await readFile(absolutePath, 'utf8');

      expect(content, `${filePath} of the deployment`).toContain(searched);
      await writeFile(absolutePath, content.replace(searched, replacement));
    },
    close: async () => {
      await server.close();
      await rm(directory, { recursive: true, force: true });
    }
  };
};

// Opens a page of the app and waits until its service worker has cached the build and controls
// the page. Returns the names of the caches of the site.
const openControlledApp = async ({ page, url = '/' }: OpenControlledAppParams) => {
  await page.goto(url);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

  return page.evaluate(() => caches.keys());
};

/** Parameters of {@link waitForCalculator}. */
interface WaitForCalculatorParams {
  /** The page of the test. */
  page: Page;
  /**
   * Name of the region of the calculator, in the language of the page.
   *
   * @default the name in French
   */
  name?: string;
}

// Waits until the keys of the calculator listen to the keyboard (see #36), and returns its result.
const waitForCalculator = async ({ page, name = CALCULATOR_NAME }: WaitForCalculatorParams) => {
  const result = page.getByRole('region', { name }).getByRole('status');

  await expect(result).toBeVisible();

  return result;
};

// Cuts the network of the pages and of the service worker: the context goes offline, and every
// request that still reaches the network fails, so only the cache of the worker answers.
const cutNetwork = async (context: BrowserContext) => {
  await context.setOffline(true);
  await context.route('**/*', route => route.abort(NETWORK_CUT_ERROR));
};

test('caches the build in one cache of its version once the page has loaded', async ({ page }) => {
  const cacheNames = await openControlledApp({ page });

  expect(cacheNames).toHaveLength(1);
  expect(cacheNames[0]).toMatch(CACHE_NAME_PATTERN);
});

test('opens and computes without a network after a first visit', async ({ page, context }) => {
  const failedRequests: string[] = [];

  await openControlledApp({ page });
  await cutNetwork(context);
  page.on('requestfailed', request => failedRequests.push(request.url()));
  await page.reload();

  const result = await waitForCalculator({ page });

  await page.keyboard.type(TYPED_KEYS);
  await expect(result).toHaveText(EXPECTED_RESULT);
  // The explanation of that result loads its own chunk (#413), beside the history or in a sheet.
  await page.getByRole('button', { name: EXPLANATION_BUTTON_NAME }).click();
  await expect(page.getByRole('heading', { name: EXPLANATION_TITLE })).toBeVisible();
  // The Settings panel loads its own chunk, on demand.
  await openSettingsPanel(page);
  await expect(page).toHaveTitle(PAGE_TITLE);
  expect(failedRequests, 'the requests that the cache could not answer').toEqual([]);
});

test.describe('in French', () => {
  test.use({ locale: FRENCH_LOCALE });

  test('turns to English without a network after a first visit, and keeps the choice', async ({
    page,
    context
  }) => {
    const failedRequests: string[] = [];

    await openControlledApp({ page });
    await cutNetwork(context);
    page.on('requestfailed', request => failedRequests.push(request.url()));
    await page.reload();
    await waitForCalculator({ page });
    const { dialog } = await openSettingsPanel(page);

    await dialog.getByRole('button', { name: ENGLISH_NAME }).click();
    await expect(page).toHaveTitle(ENGLISH_CALCULATOR_NAME);
    await page.reload();

    const result = await waitForCalculator({ page, name: ENGLISH_CALCULATOR_NAME });

    await page.keyboard.type(ENGLISH_TYPED_KEYS);
    await expect(result).toHaveText(ENGLISH_EXPECTED_RESULT);
    expect(failedRequests, 'the requests that the cache could not answer').toEqual([]);
  });
});

test.describe('in English', () => {
  test.use({ locale: ENGLISH_LOCALE });

  test('opens and computes in English without a network after a first visit', async ({
    page,
    context
  }) => {
    const failedRequests: string[] = [];

    await openControlledApp({ page });
    await cutNetwork(context);
    page.on('requestfailed', request => failedRequests.push(request.url()));
    await page.reload();

    const result = await waitForCalculator({ page, name: ENGLISH_CALCULATOR_NAME });

    await page.keyboard.type(ENGLISH_TYPED_KEYS);
    await expect(result).toHaveText(ENGLISH_EXPECTED_RESULT);
    await expect(page).toHaveTitle(ENGLISH_CALCULATOR_NAME);
    expect(failedRequests, 'the requests that the cache could not answer').toEqual([]);
  });
});

test('shows the demonstration of a session without a network', async ({ page, context }) => {
  // With less motion, each moment shows its end at once.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openControlledApp({ page });
  await cutNetwork(context);
  await page.reload();
  await waitForCalculator({ page });
  await openDemoFromInviter(page);
  await getDemoGuide(page).getByRole('button', { name: 'Suivant' }).click();

  await expect(page.locator(RESULT_SELECTOR)).toHaveText(DEMO_RESULT);
});

test('opens a shared calculation without a network', async ({ page, context }) => {
  await openControlledApp({ page });
  await cutNetwork(context);
  await page.goto(SHARED_VAT_ADDRESS);

  await expect(page.getByRole('region', { name: SHARED_CARD_NAME })).toBeVisible();
  await expect(await waitForCalculator({ page })).toHaveText(SHARED_RESULT);
});

test('shows a new deployment on the next visit, then keeps it for offline use', async ({
  page,
  context
}) => {
  const deployment = await startDeployment();

  try {
    const [cacheName] = await openControlledApp({ page, url: deployment.url });

    await deployment.replaceInFile({
      filePath: INDEX_FILE,
      searched: `<title>${PAGE_TITLE}</title>`,
      replacement: `<title>${NEXT_PAGE_TITLE}</title>`
    });
    await deployment.replaceInFile({
      filePath: SERVICE_WORKER_FILE,
      searched: cacheName,
      replacement: NEXT_CACHE_NAME
    });
    await page.reload();

    // The page comes from the network first: never the cached page of the previous deployment.
    await expect(page).toHaveTitle(NEXT_PAGE_TITLE);
    // The browser checks the worker on each visit and installs the later one, which caches the
    // later deployment and deletes the cache of the previous one.
    await expect
      .poll(() => page.evaluate(() => caches.keys()), { message: 'the caches of the site' })
      .toEqual([NEXT_CACHE_NAME]);

    await cutNetwork(context);
    await page.reload();

    const result = await waitForCalculator({ page });

    await expect(page).toHaveTitle(NEXT_PAGE_TITLE);
    await page.keyboard.type(TYPED_KEYS);
    await expect(result).toHaveText(EXPECTED_RESULT);
  } finally {
    await deployment.close();
  }
});
