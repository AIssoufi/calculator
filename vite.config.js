import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { serviceWorkerPlugin } from './scripts/service-worker/vite-plugin.mjs';

/**
 * Vite serves and builds the app from `index.html`. The build goes to `build/`, the output folder
 * of the Cloudflare Pages project, and its page loads the assets with relative paths, so it works
 * from the root of any domain, previews included. Once the build is written, the plugin of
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
    outDir: 'build'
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
