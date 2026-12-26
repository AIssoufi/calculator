import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import vm from 'node:vm';
import {
  CACHE_NAME_PREFIX,
  GENERATED_FILE_HEADER,
  INDEX_URL_PATH,
  VERSION_LENGTH
} from './constants.mjs';
import {
  createFakeScope,
  dispatchLifecycleEvent,
  SERVICE_WORKER_URL
} from './fixtures/fake-scope.mjs';
import {
  getCacheName,
  isPrecached,
  listPrecacheEntries,
  renderServiceWorker,
  toPrecachePath
} from './precache.mjs';

/** The files that the app loads, as the build names them. */
const LOADED_FILE_PATHS = [
  'index.html',
  'assets/index-Cun39bd4.js',
  'assets/index-BJVR_3ok.css',
  'assets/SettingsPanel-B8WIFavP.js',
  'fonts/sora/sora-400-600.woff2',
  'manifest.json',
  'favicon.ico',
  'favicon.svg',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-maskable-512.png'
];

/** The files of the build that the app never loads. */
const UNLOADED_FILE_PATHS = [
  '_headers',
  '_redirects',
  '_routes.json',
  '_worker.js',
  '.DS_Store',
  'fonts/sora/.DS_Store',
  '.well-known/assetlinks.json',
  '404.html',
  '503.html',
  'confidentialite.html',
  'privacy.html',
  'assets/error-pages-DSChoHBV.css',
  'assets/privacy-page-B7Vhc9qK.css',
  'og-image.png',
  'robots.txt',
  'fonts/sora/OFL.txt',
  'sw.js'
];

/** A SHA-256 in hexadecimal. */
const SHA_256_PATTERN = /^[\da-f]{64}$/;

/** Writes a build of the given files, each holding its own path, in a new temporary folder. */
const writeBuild = async filePaths => {
  const buildDirectory = await mkdtemp(path.join(tmpdir(), 'service-worker-build-'));

  for (const filePath of filePaths) {
    await mkdir(path.dirname(path.join(buildDirectory, filePath)), { recursive: true });
    await writeFile(path.join(buildDirectory, filePath), filePath);
  }

  return buildDirectory;
};

describe('isPrecached', () => {
  it('caches every file that the app loads', () => {
    for (const filePath of LOADED_FILE_PATHS) {
      assert.equal(isPrecached(filePath), true, filePath);
    }
  });

  it('leaves out the files that the app never loads', () => {
    for (const filePath of UNLOADED_FILE_PATHS) {
      assert.equal(isPrecached(filePath), false, filePath);
    }
  });

  it('matches the excluded names at the root only, not in a folder or inside a name', () => {
    for (const filePath of [
      'assets/images/key.png',
      'assets/404.html',
      'fonts/503.html',
      'assets/my-error-pages-DSChoHBV.css',
      'assets/error-pages-DSChoHBV.js',
      'compte/confidentialite.html',
      'account/privacy.html',
      'my-privacy.html',
      'assets/privacy-page-B7Vhc9qK.js',
      'assets/_redirects',
      'my_headers',
      'sw.json',
      'assets/index.min.js'
    ]) {
      assert.equal(isPrecached(filePath), true, filePath);
    }
  });
});

describe('toPrecachePath', () => {
  it('caches the page of the app under the root, which Cloudflare serves without a redirect', () => {
    assert.equal(toPrecachePath('index.html'), INDEX_URL_PATH);
  });

  it('keeps the path of every other file, an index.html of a folder included', () => {
    for (const filePath of ['assets/index-Cun39bd4.js', 'fonts/index.html', 'index.htm', '']) {
      assert.equal(toPrecachePath(filePath), filePath);
    }
  });
});

describe('listPrecacheEntries', () => {
  let buildDirectory;
  let emptyBuildDirectory;

  before(async () => {
    buildDirectory = await writeBuild([...UNLOADED_FILE_PATHS, ...LOADED_FILE_PATHS]);
    emptyBuildDirectory = await writeBuild([]);
  });

  after(async () => {
    await rm(buildDirectory, { recursive: true, force: true });
    await rm(emptyBuildDirectory, { recursive: true, force: true });
  });

  it('lists the loaded files of every folder, sorted, with / separators', async () => {
    const entries = await listPrecacheEntries(buildDirectory);

    assert.deepEqual(
      entries.map(({ filePath }) => filePath),
      [...LOADED_FILE_PATHS].sort()
    );
  });

  it('gives the SHA-256 of each content, which differs between different contents', async () => {
    const entries = await listPrecacheEntries(buildDirectory);
    const contentHashes = entries.map(({ contentHash }) => contentHash);

    for (const contentHash of contentHashes) {
      assert.match(contentHash, SHA_256_PATTERN);
    }

    assert.equal(new Set(contentHashes).size, contentHashes.length);
  });

  it('lists nothing for an empty build', async () => {
    assert.deepEqual(await listPrecacheEntries(emptyBuildDirectory), []);
  });

  it('fails on a missing build', async () => {
    await assert.rejects(listPrecacheEntries(path.join(emptyBuildDirectory, 'missing')), {
      code: 'ENOENT'
    });
  });
});

describe('getCacheName', () => {
  const entries = [
    { filePath: 'assets/index-Cun39bd4.js', contentHash: 'a'.repeat(64) },
    { filePath: 'index.html', contentHash: 'b'.repeat(64) }
  ];
  const cacheName = getCacheName(entries);

  it('gives the prefix of the caches, then a version of 16 hexadecimal characters', () => {
    assert.match(cacheName, new RegExp(`^${CACHE_NAME_PREFIX}[\\da-f]{${VERSION_LENGTH}}$`));
  });

  it('gives the same name for the same files', () => {
    assert.equal(getCacheName(entries.map(entry => ({ ...entry }))), cacheName);
  });

  it('changes when a file changes, is renamed, added or removed', () => {
    const changedEntries = [
      [{ ...entries[0] }, { ...entries[1], contentHash: 'c'.repeat(64) }],
      [{ ...entries[0], filePath: 'assets/index-Dx0.js' }, { ...entries[1] }],
      [...entries, { filePath: 'manifest.json', contentHash: 'd'.repeat(64) }],
      entries.slice(1)
    ];

    for (const changed of changedEntries) {
      assert.notEqual(getCacheName(changed), cacheName);
    }
  });

  it('gives a name to an empty build too', () => {
    assert.match(getCacheName([]), new RegExp(`^${CACHE_NAME_PREFIX}[\\da-f]{${VERSION_LENGTH}}$`));
  });
});

describe('renderServiceWorker', () => {
  const entries = [
    { filePath: 'assets/index-Cun39bd4.js', contentHash: 'a'.repeat(64) },
    { filePath: 'index.html', contentHash: 'b'.repeat(64) }
  ];
  const source = renderServiceWorker(entries);

  /** Runs the source as a browser runs `sw.js`: a script whose global scope is the worker's. */
  const runSource = scopeParams => {
    const fake = createFakeScope(scopeParams);

    vm.runInNewContext(source, Object.assign(fake.scope, { URL, Request, Response }));

    return fake;
  };

  it('starts with the line that says it is generated', () => {
    assert.equal(source.split('\n')[0], GENERATED_FILE_HEADER);
  });

  it('runs alone in the global scope of a worker, as a classic script', () => {
    const { listeners } = runSource();

    assert.deepEqual([...listeners.keys()].sort(), ['activate', 'fetch', 'install']);
  });

  it('caches the files of the build, the page under the root, in the cache of its version', async () => {
    const origin = new URL(SERVICE_WORKER_URL).origin;
    const { scope, listeners } = runSource({
      bodiesByUrl: { [`${origin}/`]: 'page', [`${origin}/assets/index-Cun39bd4.js`]: 'app' }
    });

    await dispatchLifecycleEvent({ listeners, type: 'install' });

    assert.deepEqual(await scope.caches.keys(), [getCacheName(entries)]);
    assert.deepEqual(
      [...scope.caches.cachesByName.get(getCacheName(entries)).responses.keys()],
      [`${origin}/assets/index-Cun39bd4.js`, `${origin}/`]
    );
  });
});
