import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { REASONS } from '../rules.mjs';
import { findHardCodedValuesInCss, lineOf, splitStatements } from './css.mjs';

const BREAKPOINTS = ['600px', '960px', '500px', '836px'];

const textsOf = values => values.map(({ text }) => text);

const findTexts = css => textsOf(findHardCodedValuesInCss({ css, breakpoints: BREAKPOINTS }));

describe('splitStatements', () => {
  it('cuts preludes and declarations, with their trimmed text and position', () => {
    assert.deepEqual(splitStatements('.a {\n  color: red;\n  margin: 0 }'), [
      { text: '.a', start: 0, isPrelude: true },
      { text: 'color: red', start: 7, isPrelude: false },
      { text: 'margin: 0', start: 21, isPrelude: false }
    ]);
  });

  it('reads a nested at-rule as a prelude', () => {
    assert.deepEqual(
      splitStatements('@media (width > 600px) { .a { top: 0 } }').map(({ text }) => text),
      ['@media (width > 600px)', '.a', 'top: 0']
    );
  });

  it('keeps the last declaration of a style attribute, without a semicolon', () => {
    assert.deepEqual(splitStatements('color: red; top: 0'), [
      { text: 'color: red', start: 0, isPrelude: false },
      { text: 'top: 0', start: 12, isPrelude: false }
    ]);
  });

  for (const css of ['', '  ', ';;', '{}']) {
    it(`gives no statement for ${JSON.stringify(css)}`, () => {
      assert.deepEqual(splitStatements(css), []);
    });
  }
});

describe('findHardCodedValuesInCss', () => {
  it('finds the values of the declarations, with their position', () => {
    const css = '.a {\n  color: #fff;\n  padding: var(--space-2) 12px;\n}';

    assert.deepEqual(findHardCodedValuesInCss({ css, breakpoints: BREAKPOINTS }), [
      { index: 14, text: '#fff', reason: REASONS.color },
      { index: 46, text: '12px', reason: REASONS.length }
    ]);
  });

  it('skips selectors, comments, strings and URLs', () => {
    const css = [
      '#fff .h-12px, a[data-x="12px"]:hover { content: "#fff"; }',
      "/* color: red; */ .b { background: url('/images/12px.png'); }"
    ].join('\n');

    assert.deepEqual(findTexts(css), []);
  });

  it('reads the last declaration of a block without its semicolon, and nested rules', () => {
    assert.deepEqual(findTexts('.a { margin: 4px; &:hover { color: red } }'), ['4px', 'red']);
  });

  it('allows the breakpoint tokens in media queries, and refuses other lengths there', () => {
    const css = [
      '@media (max-width: 600px) { .a { width: 100%; } }',
      '@media (min-width: 768px) { .b { width: 100%; } }',
      '@container (min-width: 300px) { .c { width: 100%; } }'
    ].join('\n');

    assert.deepEqual(findTexts(css), ['768px', '300px']);
  });

  it('allows the breakpoints in a range query, and refuses a value one pixel off', () => {
    const css = [
      '@media (width > 600px) and (height > 500px) and (height < 836px) { .a { top: 0; } }',
      '@media (min-width: 601px) and (min-height: 501px) and (max-height: 835px) { .b { top: 0; } }'
    ].join('\n');

    assert.deepEqual(findTexts(css), ['601px', '501px', '835px']);
  });

  it('allows the widths of a component in its container queries only', () => {
    const css = [
      '@container (width < 424px) { .a { top: 0; } }',
      '@container (width < 425px) { .b { top: 0; } }',
      '@media (width < 424px) { .c { width: 424px; } }'
    ].join('\n');
    const values = findHardCodedValuesInCss({
      css,
      breakpoints: BREAKPOINTS,
      containerWidths: ['424px']
    });

    assert.deepEqual(textsOf(values), ['425px', '424px', '424px']);
  });

  it('refuses a breakpoint value outside a media query', () => {
    assert.deepEqual(findTexts('.a { max-width: 600px; }'), ['600px']);
  });

  it('checks the declarations of a supports query', () => {
    assert.deepEqual(findTexts('@supports (gap: 10px) { .a { gap: var(--space-3); } }'), ['10px']);
  });

  it('skips the other at-rules and the selectors of keyframes', () => {
    const css = [
      "@import url('x.css') layer(base);",
      '@layer base, components;',
      '@keyframes spin { 50% { opacity: 0.5; } to { transform: rotate(360deg); } }',
      "@font-face { font-family: 'Sora'; font-weight: 400 600; src: url('/fonts/sora.woff2'); }"
    ].join('\n');

    assert.deepEqual(findTexts(css), []);
  });

  it('checks the declarations of a style attribute, without a block', () => {
    assert.deepEqual(findTexts('color: white; margin: 0; padding: 2em'), ['white', '2em']);
  });

  it('checks the custom properties', () => {
    assert.deepEqual(findTexts(':root { --page-margin: 1rem; }'), ['1rem']);
  });

  for (const css of ['', '   ', '{}', ';;', '}{', 'a {']) {
    it(`finds nothing in ${JSON.stringify(css)}`, () => {
      assert.deepEqual(findTexts(css), []);
    });
  }

  for (const css of [undefined, null, 42]) {
    it(`finds nothing in ${String(css)}`, () => {
      assert.deepEqual(findHardCodedValuesInCss({ css, breakpoints: BREAKPOINTS }), []);
    });
  }
});

describe('lineOf', () => {
  const text = 'a\nb\nc';

  for (const [index, line] of [
    [0, 1],
    [1, 1],
    [2, 2],
    [4, 3],
    [99, 3],
    [-1, 1]
  ]) {
    it(`gives line ${line} at the position ${index}`, () => {
      assert.equal(lineOf({ text, index }), line);
    });
  }
});
