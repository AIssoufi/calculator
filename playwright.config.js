import { defineConfig, devices } from '@playwright/test';

/** Port of `vite preview`: its default, unless a non-empty `E2E_PORT` gives a free one. */
const PORT = process.env.E2E_PORT || '4173';

/** Address of the app served by `vite preview`. */
const LOCAL_URL = `http://localhost:${PORT}/`;

/**
 * Port of the dev server of Vite, `pnpm start`: the one after the port of `vite preview`, unless a
 * non-empty `E2E_DEV_PORT` gives a free one.
 */
const DEV_PORT = process.env.E2E_DEV_PORT || String(Number(PORT) + 1);

/** Address of the app served by the dev server. */
const DEV_URL = `http://localhost:${DEV_PORT}/`;

/** The spec that opens the dev server rather than the build: it checks that React starts there. */
const DEV_SERVER_SPEC = 'dev-server.spec.ts';

/**
 * Address of a deployment to test instead of the local build, such as the Worker Preview of a
 * pull request, from a non-empty `E2E_BASE_URL`.
 */
const DEPLOYMENT_URL = process.env.E2E_BASE_URL || undefined;

/** Language of the browser that opens the pages, unless a spec asks for another one. */
const BROWSER_LOCALE = 'fr-FR';

/** Whether the tests run on the CI, which sets `CI`. */
const IS_CI = Boolean(process.env.CI);

/**
 * Whether the spec of the dev server runs, with its server: on the CI, or locally with a non-empty
 * `E2E_DEV_SERVER`, and never against a deployment.
 */
const RUNS_DEV_SERVER = !DEPLOYMENT_URL && (IS_CI || Boolean(process.env.E2E_DEV_SERVER));

/**
 * Workers that Playwright runs outside the CI: the machine that runs a test session locally is
 * shared, so a local run opens one browser at a time. The CI keeps the default of Playwright.
 */
const LOCAL_WORKERS = 1;

/**
 * Playwright runs the end-to-end tests of `e2e/` in Chromium, against the production build served
 * by `vite preview`, which runs the Cloudflare Worker with it, and which Playwright builds and
 * starts before the tests and stops after them. The spec of the dev server runs alone in its own
 * project, against the dev server of Vite, which Playwright starts too: the page that it serves
 * holds an inline script, which the Worker must leave unblocked there (#243). That project and its
 * server run on the CI only, or locally with `E2E_DEV_SERVER=1`, so that a local run of a spec
 * starts the preview server alone. A port already taken fails the run, rather than testing
 * whatever app answers on it. With `E2E_BASE_URL`, the tests run against that deployment instead,
 * without the spec of the dev server, and start no server: the few that read the build, such as the
 * test of a new deployment of the service worker, read the local one, which `pnpm build` writes
 * first. On the CI, a `test.only` left in a spec fails the run too.
 *
 * Outside the CI, one worker runs the tests, one after the other. Every test may run beside the
 * other tests of its file, so that the CI splits the suite into shards of about the same number of
 * tests (`--shard=<i>/<n>`), rather than of whole files: the accessibility spec alone takes about
 * three minutes.
 *
 * A failed test leaves its trace and a screenshot of its page in `test-results/`, which the CI
 * uploads; a passed test leaves nothing. The trace keeps the page before and after each action,
 * but not the film of screenshots that Playwright records by default: that film made every run of
 * the suite a third longer, passed tests included. A failed test is not retried: a retry that
 * passes would turn a flaky test green instead of showing it.
 *
 * The browser is in French, the language that the specs read on the pages: Playwright opens it in
 * American English by itself, and the app would answer in English (decision 0031). The specs of
 * the page in English ask for that language with `test.use({ locale })`.
 *
 * The pages register no service worker, but in the specs that test it (`offline.spec.ts`): a
 * worker answers from its cache the requests that a spec routes with `page.route`, which then
 * never sees them.
 */
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: IS_CI,
  fullyParallel: true,
  workers: IS_CI ? undefined : LOCAL_WORKERS,
  reporter: 'list',
  use: {
    baseURL: DEPLOYMENT_URL ?? LOCAL_URL,
    locale: BROWSER_LOCALE,
    trace: { mode: 'retain-on-failure', screenshots: false },
    screenshot: 'only-on-failure',
    serviceWorkers: 'block'
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      testIgnore: DEV_SERVER_SPEC
    },
    ...(RUNS_DEV_SERVER
      ? [
          {
            name: 'dev-server',
            use: { ...devices['Desktop Chrome'], baseURL: DEV_URL },
            testMatch: DEV_SERVER_SPEC
          }
        ]
      : [])
  ],
  webServer: DEPLOYMENT_URL
    ? undefined
    : [
        {
          command: `pnpm build && pnpm preview --port ${PORT} --strictPort`,
          url: LOCAL_URL
        },
        ...(RUNS_DEV_SERVER
          ? [
              {
                command: `pnpm start --port ${DEV_PORT} --strictPort`,
                url: DEV_URL
              }
            ]
          : [])
      ]
});
