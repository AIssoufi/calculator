import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { serviceWorkerPlugin } from './scripts/service-worker/vite-plugin.mjs';

/**
 * The static error pages, built with the app from the tokens of the design system (journal J7 of
 * `docs/design/refonte-neon/ECARTS.md`): the not found page, which Cloudflare serves for every
 * path that matches no file, and the page of a service unavailable. Each holds no script and loads
 * one stylesheet.
 */
const ERROR_PAGES = ['404.html', '503.html'];

/**
 * Tells whether a page of the build is an error page, which may answer at any depth of path.
 *
 * @param {string} hostId - Path of the page from the root of the project, such as `404.html`, as
 * Vite names the page that holds a built URL.
 */
const isErrorPage = hostId => ERROR_PAGES.includes(hostId);

/**
 * Vite serves and builds the app from `index.html`, and the error pages from theirs. The build
 * goes to `build/`, the output folder of the Cloudflare Pages project. The page of the app loads
 * its assets with relative paths, so it works from the root of any domain, previews included. An
 * error page loads them from the root instead: answering at `/a/b/c`, a relative path would
 * resolve inside the unknown folders. Once the build is written, the plugin of
 * `scripts/service-worker/` writes the service worker, `sw.js`, at its root, which caches the app
 * so that it opens offline.
 *
 * Vitest runs the `*.spec.ts` and `*.spec.tsx` files of `src/`, next to the code they cover, in
 * jsdom. The tests of the scripts of `scripts/` use the Node.js test runner instead (see the
 * `test` script). The globals (`describe`, `it`, `expect`, `vi`) let Testing Library
 * clean the DOM up after each test. Vitest empties the CSS that a test imports, but for the tokens,
 * which the tests of the effects read as text, so that they check the real values.
 */
export default defineConfig({
  base: './',
  build: {
    outDir: 'build',
    rolldownOptions: { input: ['index.html', ...ERROR_PAGES] }
  },
  experimental: {
    renderBuiltUrl: (filename, { hostId, hostType }) =>
      hostType === 'html' && isErrorPage(hostId) ? `/${filename}` : { relative: true }
  },
  plugins: [react(), serviceWorkerPlugin()],
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.spec.{ts,tsx}'],
    setupFiles: ['./src/setupTests.ts'],
    css: { include: [/src\/styles\/tokens\.css/] }
  }
});
