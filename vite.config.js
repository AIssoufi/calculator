import { fileURLToPath } from 'node:url';

import { cloudflare } from '@cloudflare/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { serviceWorkerPlugin } from './scripts/service-worker/vite-plugin.mjs';

/**
 * The static pages, built with the app from the tokens of the design system (journals J7 and J12
 * of `docs/design/refonte-neon/ECARTS.md`): the not found page, which the Worker serves for every
 * path that matches no file, the page of a service unavailable, and the privacy policy, served at
 * `/confidentialite`. Each holds no script and loads one stylesheet.
 */
const STATIC_PAGES = ['404.html', '503.html', 'confidentialite.html'];

/**
 * Output folder of the app, and the one of the Worker (`worker/`), apart from it: a deployment
 * serves every file of the app as a static asset, and never the code of the Worker. The Vite
 * environment of the Worker takes its name, `calculator` in `wrangler.jsonc`.
 */
const OUT_DIR = 'build';
const WORKER_ENVIRONMENT_NAME = 'calculator';
const WORKER_OUT_DIR = 'build-worker';

/**
 * Whether Vitest reads this configuration: its tests import the code they cover, and need no
 * Worker running.
 */
const isVitest = Boolean(process.env.VITEST);

/**
 * Most workers that Vitest runs outside the CI: the machine that runs a test session locally is
 * shared, so a local run takes two of its cores at most. The CI keeps the default of Vitest.
 */
const LOCAL_MAX_WORKERS = 2;

/**
 * The module that the tests of the Worker read in place of `cloudflare:workers`, which only the
 * runtime of Cloudflare provides: the base class of a Durable Object.
 */
const CLOUDFLARE_WORKERS_STAND_IN = fileURLToPath(
  new URL('./worker/testing/cloudflareWorkers.ts', import.meta.url)
);

/**
 * Vite serves and builds the app from `index.html`, and the static pages from theirs, into `build/`.
 * Every page loads its files from the root of the site: the Worker answers an app route such as
 * `/s/<id>` with `index.html`, and an unknown path at any depth with `404.html`, where a relative
 * path would resolve inside the folders of the address. The Cloudflare plugin builds the Worker of
 * `worker/` with the settings of `wrangler.jsonc` (decision 0015), and runs it, with the files of
 * the app as its static assets, under the dev server and `vite preview`. Once the build of the app
 * is written, the plugin of `scripts/service-worker/` writes the service worker, `sw.js`, at its
 * root, which caches the app so that it opens offline.
 *
 * Vitest runs the `*.spec.ts` and `*.spec.tsx` files next to the code they cover, in two projects:
 * those of the app, `src/`, in jsdom, and those of the Worker, `worker/`, in Node.js, which has
 * the `Request` and `Response` of the Workers runtime. The tests of the scripts of `scripts/` use
 * the Node.js test runner instead (see the `test` script). The globals (`describe`, `it`,
 * `expect`, `vi`) let Testing Library clean the DOM up after each test. Vitest empties the CSS that
 * a test of the app imports, but for the tokens, which the tests of the effects read as text, so
 * that they check the real values. Outside the CI, it runs two workers at most.
 */
export default defineConfig({
  environments: {
    client: {
      build: { outDir: OUT_DIR, rolldownOptions: { input: ['index.html', ...STATIC_PAGES] } }
    },
    [WORKER_ENVIRONMENT_NAME]: { build: { outDir: WORKER_OUT_DIR } }
  },
  plugins: [react(), isVitest ? [] : cloudflare(), serviceWorkerPlugin()],
  test: {
    globals: true,
    maxWorkers: process.env.CI ? undefined : LOCAL_MAX_WORKERS,
    projects: [
      {
        extends: true,
        test: {
          name: 'app',
          environment: 'jsdom',
          include: ['src/**/*.spec.{ts,tsx}'],
          setupFiles: ['./src/setupTests.ts'],
          css: { include: [/src\/styles\/tokens\.css/] }
        }
      },
      {
        extends: true,
        resolve: { alias: { 'cloudflare:workers': CLOUDFLARE_WORKERS_STAND_IN } },
        test: { name: 'worker', environment: 'node', include: ['worker/**/*.spec.ts'] }
      }
    ]
  }
});
