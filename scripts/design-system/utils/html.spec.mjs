import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { REASONS } from '../rules.mjs';
import { findHardCodedValuesInHtml } from './html.mjs';

const BREAKPOINTS = ['600px', '960px', '500px'];

const findTexts = html =>
  findHardCodedValuesInHtml({ html, breakpoints: BREAKPOINTS }).map(({ text }) => text);

describe('findHardCodedValuesInHtml', () => {
  it('finds the values of a style block, with their position in the page', () => {
    const html = '<head>\n<style>\n  body { color: #222; }\n</style>';

    assert.deepEqual(findHardCodedValuesInHtml({ html, breakpoints: BREAKPOINTS }), [
      { index: 31, text: '#222', reason: REASONS.color }
    ]);
  });

  it('finds the values of every style block and style attribute, in the order of the page', () => {
    const html = [
      '<style media="screen">a { padding: 4px; }</style>',
      '<p style="margin: 3em">x</p>',
      '<STYLE>@media (min-width: 700px) { a { color: var(--ink); } }</STYLE>',
      "<span style='color: red'>y</span>"
    ].join('\n');

    assert.deepEqual(findTexts(html), ['4px', '3em', '700px', 'red']);
  });

  it('skips the values outside the styles, such as the color of the browser', () => {
    const html = [
      '<meta name="theme-color" content="#05060d" />',
      '<link rel="stylesheet" href="/a.css" />',
      '<p data-style="color: red">#fff 12px</p>'
    ].join('\n');

    assert.deepEqual(findTexts(html), []);
  });

  it('skips the comments of the page', () => {
    assert.deepEqual(findTexts('<!-- <p style="color: red"> --><p>ok</p>'), []);
  });

  it('allows the tokens of the design system', () => {
    const html = '<style>body { background: var(--bg-000); min-height: 100dvh; }</style>';

    assert.deepEqual(findTexts(html), []);
  });

  for (const html of ['', '<p>no style</p>', '<style></style>', '<p style="">x</p>']) {
    it(`finds nothing in ${JSON.stringify(html)}`, () => {
      assert.deepEqual(findTexts(html), []);
    });
  }

  for (const html of [undefined, null, 42]) {
    it(`finds nothing in ${String(html)}`, () => {
      assert.deepEqual(findHardCodedValuesInHtml({ html, breakpoints: BREAKPOINTS }), []);
    });
  }
});
