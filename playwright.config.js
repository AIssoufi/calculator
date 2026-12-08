import { defineConfig, devices } from '@playwright/test';

/** Port of `vite preview`: its default, unless a non-empty `E2E_PORT` gives a free one. */
const PORT = process.env.E2E_PORT || '4173';

/** Address of the app served by `vite preview`. */
const BASE_URL = `http://localhost:${PORT}/`;

/**
 * Playwright runs the end-to-end tests of `e2e/` in Chromium, against the production build served
 * by `vite preview`, which it builds and starts before the tests and stops after them. A port
 * already taken fails the run, rather than testing whatever app answers on it. On the CI, a
 * `test.only` left in a spec fails the run too.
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
    baseURL: BASE_URL,
    trace: { mode: 'retain-on-failure', screenshots: false },
    screenshot: 'only-on-failure',
    serviceWorkers: 'block'
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ],
  webServer: {
    command: `pnpm build && pnpm preview --port ${PORT} --strictPort`,
    url: BASE_URL
  }
});
