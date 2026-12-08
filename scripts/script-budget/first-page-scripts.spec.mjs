import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  formatBudgetReport,
  formatBudgetSummary,
  listFirstPageScripts,
  readAttributes,
  sumGzipBytes,
  toBuildPath
} from './first-page-scripts.mjs';

/** The head of the first page, as Vite builds it. */
const BUILT_PAGE = `<!doctype html>
<html lang="fr">
  <head>
    <link rel="canonical" href="https://calculator.issoufi.fr/" />
    <link rel="manifest" href="/manifest.json" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <script type="module" crossorigin src="/assets/index-CUTNP5dq.js"></script>
    <link rel="modulepreload" crossorigin href="/assets/Icon-DGYJ0bch.js">
    <link rel="stylesheet" crossorigin href="/assets/index-XYaKroW9.css">
  </head>
</html>`;

/** Measures of the two scripts of the first page. */
const MEASURES = [
  { path: 'assets/index-a.js', gzipBytes: 83_613 },
  { path: 'assets/Icon-b.js', gzipBytes: 9_304 }
];

describe('readAttributes', () => {
  it('reads double-quoted, single-quoted, bare and empty attributes', () => {
    const attributes = readAttributes(` rel="modulepreload" href='/a.js' type=module crossorigin`);

    assert.deepEqual(Object.fromEntries(attributes), {
      rel: 'modulepreload',
      href: '/a.js',
      type: 'module',
      crossorigin: ''
    });
  });

  it('names the attributes in lower case', () => {
    assert.equal(readAttributes(' SRC="/a.js"').get('src'), '/a.js');
  });

  it('reads no attribute from an empty tag', () => {
    assert.equal(readAttributes('').size, 0);
    assert.equal(readAttributes(' /').size, 0);
  });
});

describe('toBuildPath', () => {
  it('gives the path from the root of the build', () => {
    assert.equal(toBuildPath('/assets/index-a.js'), 'assets/index-a.js');
    assert.equal(toBuildPath('assets/index-a.js'), 'assets/index-a.js');
    assert.equal(toBuildPath('./assets/index-a.js'), 'assets/index-a.js');
  });

  it('leaves out the query and the hash', () => {
    assert.equal(toBuildPath('/assets/index-a.js?v=1#top'), 'assets/index-a.js');
  });

  it('decodes the escapes of the path, and keeps a malformed one as it is', () => {
    assert.equal(toBuildPath('/assets/my%20script.js'), 'assets/my script.js');
    assert.equal(toBuildPath('/assets/a%E0%A4%A.js'), 'assets/a%E0%A4%A.js');
  });

  it('stays inside the build', () => {
    assert.equal(toBuildPath('/../../etc/passwd'), 'etc/passwd');
  });

  it('refuses the files of another origin', () => {
    assert.equal(toBuildPath('https://cdn.example.com/a.js'), null);
    assert.equal(toBuildPath('//cdn.example.com/a.js'), null);
    assert.equal(toBuildPath('data:text/javascript,alert(1)'), null);
  });

  it('refuses a URL that names no file', () => {
    assert.equal(toBuildPath('/'), null);
    assert.equal(toBuildPath(''), null);
    assert.equal(toBuildPath('http://['), null);
  });
});

describe('listFirstPageScripts', () => {
  it('lists the entry script and the chunks it preloads, as the method of J134 counts them', () => {
    assert.deepEqual(listFirstPageScripts(BUILT_PAGE), [
      'assets/index-CUTNP5dq.js',
      'assets/Icon-DGYJ0bch.js'
    ]);
  });

  it('counts a classic script and a preload among other link types', () => {
    const html = `<SCRIPT src="/legacy.js"></SCRIPT><link rel="ModulePreload prefetch" href="/b.js">`;

    assert.deepEqual(listFirstPageScripts(html), ['legacy.js', 'b.js']);
  });

  it('counts a script once, even named twice', () => {
    const html = `<script type="module" src="/a.js"></script><link rel="modulepreload" href="/a.js">`;

    assert.deepEqual(listFirstPageScripts(html), ['a.js']);
  });

  it('leaves out inline scripts, the other links and the scripts of another origin', () => {
    const html = [
      '<script>window.ready = true;</script>',
      '<script type="module" src=""></script>',
      '<link rel="preload" as="script" href="/late.js">',
      '<link rel="modulepreload">',
      '<link href="/no-rel.js">',
      '<script src="https://cdn.example.com/lib.js"></script>'
    ].join('');

    assert.deepEqual(listFirstPageScripts(html), []);
  });

  it('lists nothing in a page without tags, or an empty one', () => {
    assert.deepEqual(listFirstPageScripts('<p>no script</p>'), []);
    assert.deepEqual(listFirstPageScripts(''), []);
  });
});

describe('sumGzipBytes', () => {
  it('adds up the sizes', () => {
    assert.equal(sumGzipBytes(MEASURES), 92_917);
  });

  it('gives 0 for no script', () => {
    assert.equal(sumGzipBytes([]), 0);
  });
});

describe('formatBudgetReport', () => {
  it('lists each script, then the margin under the budget', () => {
    assert.equal(
      formatBudgetReport({ measures: MEASURES, budgetBytes: 96_391 }),
      [
        'Scripts of the first page, gzipped (budget of #263):',
        '  83,613 B  assets/index-a.js',
        '   9,304 B  assets/Icon-b.js',
        '92,917 B in all, for a budget of 96,391 B: 3,474 B under it'
      ].join('\n')
    );
  });

  it('says how far over the budget the scripts are', () => {
    const report = formatBudgetReport({ measures: MEASURES, budgetBytes: 92_916 });

    assert.match(report, /92,917 B in all, for a budget of 92,916 B: 1 B over it$/);
  });

  it('puts a total equal to the budget under it', () => {
    const report = formatBudgetReport({ measures: MEASURES, budgetBytes: 92_917 });

    assert.match(report, /: 0 B under it$/);
  });
});

describe('formatBudgetSummary', () => {
  it('writes a Markdown table of the scripts, then the verdict', () => {
    assert.equal(
      formatBudgetSummary({ measures: MEASURES, budgetBytes: 96_391 }),
      [
        '### Scripts of the first page',
        '',
        '| Script | Gzipped |',
        '| --- | ---: |',
        '| `assets/index-a.js` | 83,613 B |',
        '| `assets/Icon-b.js` | 9,304 B |',
        '',
        '92,917 B in all, for a budget of 96,391 B: 3,474 B under it.',
        ''
      ].join('\n')
    );
  });
});
