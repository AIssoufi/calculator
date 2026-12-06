import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { maskCss } from './css-mask.mjs';

describe('maskCss', () => {
  it('blanks out comments, keeping their line breaks', () => {
    assert.equal(maskCss('a/* #fff\n12px */b'), 'a       \n       b');
  });

  it('blanks out the content of strings, keeping their quotes', () => {
    assert.equal(maskCss(`"#fff" '12px'`), `"    " '    '`);
  });

  it('keeps an escaped quote inside its string', () => {
    assert.equal(maskCss(`'a\\'b' c`), `'    ' c`);
  });

  it('blanks out the arguments of url(), quoted or not', () => {
    assert.equal(maskCss('url(/x-12px.png) URL("#a")'), 'url(           ) URL(    )');
  });

  it('keeps a name that ends with url(', () => {
    assert.equal(maskCss('my-url(12px)'), 'my-url(12px)');
  });

  it('blanks out up to the end of an unclosed comment, string or url()', () => {
    assert.equal(maskCss('a /* 12px'), 'a        ');
    assert.equal(maskCss("a '12px"), "a '    ");
    assert.equal(maskCss('url(12px'), 'url(    ');
  });

  it('keeps the length of the text', () => {
    const css = '.a { background: url(\'bg.jpg\'); content: "x"; } /* end */';

    assert.equal(maskCss(css).length, css.length);
  });
});
