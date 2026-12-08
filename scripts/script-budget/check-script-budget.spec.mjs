import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { gzipSync } from 'node:zlib';
import { checkScriptBudget } from './check-script-budget.mjs';
import { FIRST_PAGE_SCRIPT_BUDGET_BYTES, GZIP_LEVEL } from './constants.mjs';

/** Content of the entry script of the fake build. */
const ENTRY_SCRIPT = 'console.log("entry");'.repeat(50);

/** Content of the chunk that the fake page preloads. */
const PRELOADED_SCRIPT = 'export const shared = 1;'.repeat(20);

/** Content of a chunk that the app loads on demand, which the budget leaves out. */
const LAZY_SCRIPT = 'export const later = 2;'.repeat(400);

/** The first page of the fake build. */
const PAGE = `<!doctype html><html><head>
<script type="module" crossorigin src="/assets/index-a.js"></script>
<link rel="modulepreload" crossorigin href="/assets/Icon-b.js">
</head></html>`;

/** Size of a script gzipped as the measure does. */
const gzipBytesOf = content => gzipSync(Buffer.from(content), { level: GZIP_LEVEL }).length;

/** Writes a build in a new temporary folder, from the path and the content of each file. */
const writeBuild = async files => {
  const directory = await mkdtemp(path.join(tmpdir(), 'script-budget-'));

  for (const [filePath, content] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(directory, filePath)), { recursive: true });
    await writeFile(path.join(directory, filePath), content);
  }

  return directory;
};

describe('checkScriptBudget', () => {
  /** @type {string[]} */
  const directories = [];
  /** @type {string} */
  let buildDirectory;

  before(async () => {
    buildDirectory = await writeBuild({
      'index.html': PAGE,
      'assets/index-a.js': ENTRY_SCRIPT,
      'assets/Icon-b.js': PRELOADED_SCRIPT,
      'assets/lazy-c.js': LAZY_SCRIPT
    });
    directories.push(buildDirectory);
  });

  after(async () => {
    await Promise.all(directories.map(directory => rm(directory, { recursive: true })));
  });

  it('measures the scripts of the first page, gzipped, the lazy chunks left out', async () => {
    const result = await checkScriptBudget({ buildDirectory });
    const expectedTotal = gzipBytesOf(ENTRY_SCRIPT) + gzipBytesOf(PRELOADED_SCRIPT);

    assert.deepEqual(result.measures, [
      { path: 'assets/index-a.js', gzipBytes: gzipBytesOf(ENTRY_SCRIPT) },
      { path: 'assets/Icon-b.js', gzipBytes: gzipBytesOf(PRELOADED_SCRIPT) }
    ]);
    assert.equal(result.totalBytes, expectedTotal);
  });

  it('measures against the budget of the redesign by default', async () => {
    const result = await checkScriptBudget({ buildDirectory });

    assert.equal(result.budgetBytes, FIRST_PAGE_SCRIPT_BUDGET_BYTES);
    assert.equal(result.isOverBudget, false);
  });

  it('passes a total equal to the budget, and fails one byte over it', async () => {
    const { totalBytes } = await checkScriptBudget({ buildDirectory });
    const atBudget = await checkScriptBudget({ buildDirectory, budgetBytes: totalBytes });
    const overBudget = await checkScriptBudget({ buildDirectory, budgetBytes: totalBytes - 1 });

    assert.equal(atBudget.isOverBudget, false);
    assert.equal(overBudget.isOverBudget, true);
  });

  it('refuses a page that names no script', async () => {
    const directory = await writeBuild({ 'index.html': '<p>no script</p>' });
    directories.push(directory);

    await assert.rejects(checkScriptBudget({ buildDirectory: directory }), {
      message: 'index.html names no script: the measure would count nothing'
    });
  });

  it('refuses a build without its page', async () => {
    const directory = await writeBuild({ 'assets/index-a.js': ENTRY_SCRIPT });
    directories.push(directory);

    await assert.rejects(checkScriptBudget({ buildDirectory: directory }), { code: 'ENOENT' });
  });

  it('refuses a page that names a script the build lacks', async () => {
    const directory = await writeBuild({ 'index.html': PAGE, 'assets/index-a.js': ENTRY_SCRIPT });
    directories.push(directory);

    await assert.rejects(checkScriptBudget({ buildDirectory: directory }), { code: 'ENOENT' });
  });
});
