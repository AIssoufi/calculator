// Runs the check of the values written by hand on the repository, as the CI does through
// `pnpm test`, and on a fixture that holds a sample of each case.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import {
  checkHardCodedValues,
  findHardCodedValuesInFile,
  formatViolation,
  listCheckedFiles,
  readBreakpoints
} from './check-hard-coded-values.mjs';
import { CONTAINER_WIDTH_EXCEPTIONS, LEGACY_FILES } from './constants.mjs';
import { REASONS } from './rules.mjs';

/** Root of the repository, from this folder. */
const REPOSITORY_ROOT = join(import.meta.dirname, '..', '..');

/** A small project with a sample of each case: clean files, refused values, legacy files. */
const FIXTURE_ROOT = join(import.meta.dirname, 'fixtures', 'project');

/** The legacy list of the fixture: a file still legacy, one already rewritten, one removed. */
const FIXTURE_LEGACY_FILES = [
  { path: 'src/Legacy/Legacy.css', ticket: 'T2' },
  { path: 'src/Cleaned/Cleaned.css', ticket: 'T2' },
  { path: 'src/Gone/Gone.css', ticket: 'T8' }
];

const BREAKPOINTS = ['600px', '960px', '500px', '836px', '650px', '870px', '664px'];

describe('the styles of the app', () => {
  const result = checkHardCodedValues({ rootDirectory: REPOSITORY_ROOT });

  it('hold no color, length or duration written by hand, but in the tokens and legacy files', () => {
    assert.deepEqual(result.violations.map(formatViolation), []);
  });

  it('list as legacy only files that still hold values written by hand', () => {
    assert.deepEqual(result.cleanLegacyFiles, [], 'legacy files to take off LEGACY_FILES');
    assert.deepEqual(result.missingLegacyFiles, [], 'legacy files that do not exist');
  });

  it('list each legacy file once, with the ticket that rewrites it', () => {
    const paths = LEGACY_FILES.map(({ path }) => path);

    assert.equal(new Set(paths).size, paths.length);

    for (const { path, ticket } of LEGACY_FILES) {
      assert.match(ticket, /^T\d+ \(#\d+\)$/, `the ticket of ${path}`);
    }
  });
});

describe('checkHardCodedValues', () => {
  const result = checkHardCodedValues({
    rootDirectory: FIXTURE_ROOT,
    legacyFiles: FIXTURE_LEGACY_FILES
  });

  it('refuses the sample values, with their file and line', () => {
    assert.deepEqual(result.violations.map(formatViolation), [
      `index.html:6: 768px, ${REASONS.breakpoint}`,
      `src/Sample/Sample.css:3: 12px, ${REASONS.length}`,
      `src/Sample/Sample.tsx:1: #fff, ${REASONS.color}`
    ]);
  });

  it('allows the values of a legacy file apart', () => {
    assert.deepEqual(result.legacyViolations.map(formatViolation), [
      `src/Legacy/Legacy.css:3: #d6d6d6, ${REASONS.color}`
    ]);
  });

  it('names the legacy files to take off the list', () => {
    assert.deepEqual(result.cleanLegacyFiles, ['src/Cleaned/Cleaned.css']);
    assert.deepEqual(result.missingLegacyFiles, ['src/Gone/Gone.css']);
  });

  it('refuses the values of the legacy files once the list is empty', () => {
    const { violations } = checkHardCodedValues({ rootDirectory: FIXTURE_ROOT, legacyFiles: [] });

    assert.ok(violations.some(({ path }) => path === 'src/Legacy/Legacy.css'));
  });

  it('fails when the tokens of the root are missing', () => {
    assert.throws(
      () => checkHardCodedValues({ rootDirectory: join(FIXTURE_ROOT, 'src'), legacyFiles: [] }),
      /ENOENT/
    );
  });
});

describe('listCheckedFiles', () => {
  it('lists the stylesheets, the scripts and the pages, but the tokens and the tests', () => {
    assert.deepEqual(listCheckedFiles(FIXTURE_ROOT), [
      'index.html',
      'src/Clean/Clean.css',
      'src/Clean/Clean.tsx',
      'src/Cleaned/Cleaned.css',
      'src/Legacy/Legacy.css',
      'src/Sample/Sample.css',
      'src/Sample/Sample.tsx'
    ]);
  });

  it('lists nothing in a folder without sources nor pages', () => {
    assert.deepEqual(listCheckedFiles(join(FIXTURE_ROOT, 'src', 'Clean')), []);
  });
});

describe('readBreakpoints', () => {
  it('reads the value of each breakpoint token, in the order of the list', () => {
    const css =
      ':root { --bp-session-header: 664px; --bp-shared-card: 870px; --bp-tall-phone: 650px; --bp-tall: 836px; ' +
      '--bp-short: 500px; --bp-compact : 600px; --bp-wide: 960px ; }';

    assert.deepEqual(readBreakpoints(css), BREAKPOINTS);
  });

  for (const css of [
    ':root { --bp-compact: 600px; --bp-wide: 960px; }',
    ':root { --bp-compact: 600px; --bp-wide: 960px; --bp-short: 500px; }',
    ':root { --bp-compact: 600px; --bp-wide: 960px; --bp-short: 500px; --bp-tall: 836px; }',
    ':root { --bp-compact: 600px; --bp-wide: 960px; --bp-short: 500px; --bp-tall-phone: 650px; }',
    ':root { --bp-compact: 600px; --bp-wide: 960px; --bp-short: 500px; --bp-tall: 836px; ' +
      '--bp-tall-phone: 650px; }',
    ':root { --bp-compact: 600px; --bp-wide: 960px; --bp-short: 500px; --bp-tall: 836px; ' +
      '--bp-tall-phone: 650px; --bp-shared-card: 870px; }',
    '',
    null,
    undefined
  ]) {
    it(`refuses tokens without every breakpoint: ${JSON.stringify(css)}`, () => {
      assert.throws(() => readBreakpoints(css), /The tokens declare no --bp-/);
    });
  }
});

describe('CONTAINER_WIDTH_EXCEPTIONS', () => {
  for (const { path, widths, decision } of CONTAINER_WIDTH_EXCEPTIONS) {
    it(`names the decision of ${path}, which writes each of its widths`, () => {
      const content = readFileSync(join(REPOSITORY_ROOT, path), 'utf8');

      assert.match(decision, /^#\d+$/);

      for (const width of widths) {
        assert.ok(content.includes(`@container (width < ${width})`), `${width} in ${path}`);
      }
    });

    it(`allows the widths of ${path} in that file only`, () => {
      const content = widths
        .map(width => `@container (width < ${width}) { .a { top: 0; } }`)
        .join('');
      const findIn = file =>
        findHardCodedValuesInFile({ path: file, content, breakpoints: BREAKPOINTS });

      assert.deepEqual(findIn(path), []);
      assert.equal(findIn('src/Other/Other.css').length, widths.length);
    });
  }
});

describe('findHardCodedValuesInFile', () => {
  const sample = 'color: red';

  it('reads a page through its styles', () => {
    const content = `<p title="${sample}" style="${sample}"></p>`;

    assert.equal(
      findHardCodedValuesInFile({ path: 'a.html', content, breakpoints: BREAKPOINTS }).length,
      1
    );
  });

  it('reads a stylesheet as CSS', () => {
    const content = `.a { ${sample} }`;

    assert.equal(
      findHardCodedValuesInFile({ path: 'a.css', content, breakpoints: BREAKPOINTS }).length,
      1
    );
  });

  it('reads a script through its inline styles', () => {
    const content = `const a = <p title="red" style={{ color: 'red' }} />;`;

    assert.equal(
      findHardCodedValuesInFile({ path: 'a.tsx', content, breakpoints: BREAKPOINTS }).length,
      1
    );
  });
});
