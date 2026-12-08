import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { CLIENT_ENVIRONMENT_NAME, SERVICE_WORKER_FILE_NAME } from './constants.mjs';
import { listPrecacheEntries, renderServiceWorker } from './precache.mjs';

/**
 * The Vite plugin that writes the service worker of the app, `sw.js`, at the root of the build.
 * Once Vite has written the bundle and copied the public folder, it lists the files of the build
 * that the app loads and writes a worker that caches them, so that the installed app opens
 * offline. It runs on `vite build` only, for the app alone, the `client` environment of Vite: the
 * dev server registers no worker, and the build of the Cloudflare Worker has no page to cache.
 *
 * @returns {import('vite').Plugin} The plugin, for the `plugins` of `vite.config.js`.
 */
export const serviceWorkerPlugin = () => ({
  name: 'calculator:service-worker',
  apply: 'build',
  applyToEnvironment: environment => environment.name === CLIENT_ENVIRONMENT_NAME,
  async writeBundle() {
    const { config, logger } = this.environment;
    const buildDirectory = path.resolve(config.root, config.build.outDir);
    const entries = await listPrecacheEntries(buildDirectory);

    await writeFile(
      path.join(buildDirectory, SERVICE_WORKER_FILE_NAME),
      renderServiceWorker(entries)
    );
    logger.info(`${SERVICE_WORKER_FILE_NAME} caches ${entries.length} files of the build.`);
  }
});
