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

/**
 * Playwright runs the end-to-end tests of `e2e/` in Chromium, against the production build served
 * by `vite preview`, which runs the Cloudflare Worker with it, and which Playwright builds and
 * starts before the tests and stops after them. The spec of the dev server runs alone in its own
 * project, against the dev server of Vite, which Playwright starts too: the page that it serves
 * holds an inline script, which the Worker must leave unblocked there (#243). A port already taken
 * fails the run, rather than testing whatever app answers on it. With `E2E_BASE_URL`, the tests run
 * against that deployment instead, without the spec of the dev server, and start no server: the
 * few that read the build, such as the test of a new deployment of the service worker, read the
 * local one, which `pnpm build` writes first. On the CI, a `test.only` left in a spec fails the run
 * too.
 *
 * A failed test leaves its trace and a screenshot of its page in `test-results/`, which the CI
 * uploads; a passed test leaves nothing. The trace keeps the page before and after each action,
 * but not the film of screenshots that Playwright records by default: that film made every run of
 * the suite a third longer, passed tests included. A failed test is not retried: a retry that
 * passes would turn a flaky test green instead of showing it.
 *
 * The pages register no service worker, but in the specs that test it (`offline.spec.ts`): a
 * worker answers from its cache the requests that a spec routes with `page.route`, which then
 * never sees them.
 */
export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  use: {
    baseURL: DEPLOYMENT_URL ?? LOCAL_URL,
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
    ...(DEPLOYMENT_URL
      ? []
      : [
          {
            name: 'dev-server',
            use: { ...devices['Desktop Chrome'], baseURL: DEV_URL },
            testMatch: DEV_SERVER_SPEC
          }
        ])
  ],
  webServer: DEPLOYMENT_URL
    ? undefined
    : [
        {
          command: `pnpm build && pnpm preview --port ${PORT} --strictPort`,
          url: LOCAL_URL
        },
        {
          command: `pnpm start --port ${DEV_PORT} --strictPort`,
          url: DEV_URL
        }
      ]
});
