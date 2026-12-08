import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { SERVICE_WORKER_FILE_NAME } from './constants.mjs';
import { listPrecacheEntries, renderServiceWorker } from './precache.mjs';

/**
 * The Vite plugin that writes the service worker of the app, `sw.js`, at the root of the build.
 * Once Vite has written the bundle and copied the public folder, it lists the files of the build
 * that the app loads and writes a worker that caches them, so that the installed app opens
 * offline. It runs on `vite build` only: the dev server registers no worker.
 *
 * @returns {import('vite').Plugin} The plugin, for the `plugins` of `vite.config.js`.
 */
export const serviceWorkerPlugin = () => {
  /** @type {string} */
  let buildDirectory;
  /** @type {import('vite').Logger} */
  let logger;

  return {
    name: 'calculator:service-worker',
    apply: 'build',
    configResolved(config) {
      buildDirectory = path.resolve(config.root, config.build.outDir);
      logger = config.logger;
    },
    async writeBundle() {
      const entries = await listPrecacheEntries(buildDirectory);

      await writeFile(
        path.join(buildDirectory, SERVICE_WORKER_FILE_NAME),
        renderServiceWorker(entries)
      );
      logger.info(`${SERVICE_WORKER_FILE_NAME} caches ${entries.length} files of the build.`);
    }
  };
};
