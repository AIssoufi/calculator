import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  CACHE_NAME_PREFIX,
  EXCLUDED_PATH_PATTERNS,
  GENERATED_FILE_HEADER,
  INDEX_FILE_PATH,
  INDEX_URL_PATH,
  NETWORK_TIMEOUT_MS,
  VERSION_LENGTH
} from './constants.mjs';
import { runServiceWorker } from './service-worker.mjs';

/** Indent of the configuration that the service worker receives, for whoever reads `sw.js`. */
const JSON_INDENT = 2;

/**
 * @typedef {object} PrecacheEntry
 * @property {string} filePath - Path of the file from the root of the build, with `/` separators.
 * @property {string} contentHash - SHA-256 of its content, in hexadecimal.
 */

/**
 * Tells whether the service worker caches a file of the build: every file but those that the app
 * never loads.
 *
 * @param {string} filePath - Path of the file from the root of the build, with `/` separators.
 * @returns {boolean} Whether the file is cached.
 * @example
 * isPrecached('assets/index-Cun39bd4.js'); // true
 * isPrecached('og-image.png'); // false
 */
export const isPrecached = filePath =>
  !EXCLUDED_PATH_PATTERNS.some(pattern => pattern.test(filePath));

/**
 * Gives the URL that a file of the build is cached under, relative to the service worker: its
 * path, but for the page of the app, cached under the root.
 *
 * @param {string} filePath - Path of the file from the root of the build, with `/` separators.
 * @returns {string} Its URL relative to the service worker.
 * @example
 * toPrecachePath('index.html'); // './'
 * toPrecachePath('fonts/sora/sora-400-600.woff2'); // 'fonts/sora/sora-400-600.woff2'
 */
export const toPrecachePath = filePath =>
  filePath === INDEX_FILE_PATH ? INDEX_URL_PATH : filePath;

/**
 * Gives the SHA-256 of a text or a file content, in hexadecimal.
 *
 * @param {string | Uint8Array} content - The content to hash.
 * @returns {string} Its 64 hexadecimal characters.
 */
const hashContent = content => createHash('sha256').update(content).digest('hex');

/**
 * Lists the files of a build that the service worker caches, each with the hash of its content,
 * sorted by path so that the same build always gives the same list.
 *
 * @param {string} buildDirectory - Absolute path of the build.
 * @returns {Promise<PrecacheEntry[]>} The cached files; none for an empty build.
 */
export const listPrecacheEntries = async buildDirectory => {
  const entries = await readdir(buildDirectory, { recursive: true, withFileTypes: true });
  const filePaths = entries
    .filter(entry => entry.isFile())
    .map(entry =>
      path
        .relative(buildDirectory, path.join(entry.parentPath, entry.name))
        .split(path.sep)
        .join('/')
    )
    .filter(isPrecached)
    .sort();

  return Promise.all(
    filePaths.map(async filePath => ({
      filePath,
      contentHash: hashContent(await readFile(path.join(buildDirectory, filePath)))
    }))
  );
};

/**
 * Gives the name of the cache of a deployment: it changes whenever a cached file is added,
 * removed, renamed or changed, which changes the service worker, so that the browsers install the
 * new one.
 *
 * @param {PrecacheEntry[]} entries - The cached files, sorted by path.
 * @returns {string} The prefix of the caches, then the version of the deployment.
 * @example
 * getCacheName([{ filePath: 'index.html', contentHash: 'a1…' }]); // 'calculator-precache-3f2c…'
 */
export const getCacheName = entries => {
  const listing = entries.map(({ filePath, contentHash }) => `${filePath} ${contentHash}\n`);
  const version = hashContent(listing.join('')).slice(0, VERSION_LENGTH);

  return `${CACHE_NAME_PREFIX}${version}`;
};

/**
 * Writes the source of the service worker of a deployment: the code of `runServiceWorker`, called
 * with the cache name and the URLs of the cached files.
 *
 * @param {PrecacheEntry[]} entries - The cached files, sorted by path.
 * @returns {string} The content of `sw.js`.
 */
export const renderServiceWorker = entries => {
  const config = {
    cacheName: getCacheName(entries),
    cacheNamePrefix: CACHE_NAME_PREFIX,
    indexPath: INDEX_URL_PATH,
    networkTimeoutMs: NETWORK_TIMEOUT_MS,
    precachePaths: entries.map(({ filePath }) => toPrecachePath(filePath))
  };

  return [
    GENERATED_FILE_HEADER,
    `(${runServiceWorker.toString()})(${JSON.stringify(config, null, JSON_INDENT)});`,
    ''
  ].join('\n');
};
