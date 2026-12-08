import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, it, mock } from 'node:test';
import { SERVICE_WORKER_FILE_NAME } from './constants.mjs';
import { listPrecacheEntries, renderServiceWorker } from './precache.mjs';
import { serviceWorkerPlugin } from './vite-plugin.mjs';

/** Output folder of the build, relative to the root of the project, as `vite.config.js` sets it. */
const OUT_DIR = 'build';

/** A small build: the page, a script, a font and the headers file, which is not cached. */
const BUILD_FILES = {
  'index.html': '<title>Calculatrice</title>',
  'assets/index-abc.js': 'console.log("app")',
  'fonts/sora/sora-400-600.woff2': 'wOF2',
  _headers: '/*'
};

describe('serviceWorkerPlugin', () => {
  let root;
  let buildDirectory;
  let info;

  /** Runs the hooks of the plugin as `vite build` does, once the bundle is written. */
  const runBuild = async () => {
    const plugin = serviceWorkerPlugin();

    plugin.configResolved({ root, build: { outDir: OUT_DIR }, logger: { info } });
    await plugin.writeBundle();

    return readFile(path.join(buildDirectory, SERVICE_WORKER_FILE_NAME), 'utf8');
  };

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), 'service-worker-plugin-'));
    buildDirectory = path.join(root, OUT_DIR);
    info = mock.fn();

    for (const [filePath, content] of Object.entries(BUILD_FILES)) {
      await mkdir(path.dirname(path.join(buildDirectory, filePath)), { recursive: true });
      await writeFile(path.join(buildDirectory, filePath), content);
    }
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('runs on the build only, not on the dev server nor in the tests', () => {
    assert.equal(serviceWorkerPlugin().apply, 'build');
  });

  it('writes the service worker of the build at its root, and says how many files it caches', async () => {
    const source = await runBuild();

    assert.equal(source, renderServiceWorker(await listPrecacheEntries(buildDirectory)));
    assert.deepEqual(
      info.mock.calls.map(call => call.arguments),
      [[`${SERVICE_WORKER_FILE_NAME} caches 3 files of the build.`]]
    );
  });

  it('writes the same worker when the same build runs again over the previous one', async () => {
    const firstSource = await runBuild();

    assert.equal(await runBuild(), firstSource);
  });

  it('writes another worker when a cached file changes, so that browsers install it', async () => {
    const firstSource = await runBuild();

    await writeFile(path.join(buildDirectory, 'index.html'), '<title>Nouvelle version</title>');

    assert.notEqual(await runBuild(), firstSource);
  });

  it('writes the same worker when a file that is not cached changes', async () => {
    const firstSource = await runBuild();

    await writeFile(path.join(buildDirectory, '_headers'), '/assets/*');

    assert.equal(await runBuild(), firstSource);
  });

  it('fails the build when the output folder is missing', async () => {
    await rm(buildDirectory, { recursive: true, force: true });

    await assert.rejects(runBuild(), { code: 'ENOENT' });
  });
});
