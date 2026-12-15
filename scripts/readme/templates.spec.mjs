import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  BANNER_CHIPS,
  BANNER_LOGO_GAP_PX,
  BANNER_LOGO_SIGN_PX,
  BANNER_SIZE,
  BANNER_TAGLINE,
  COMPOSED_PHONE_SIZE,
  buildBannerPage,
  buildDots,
  buildFontFaces,
  buildPhonesPage
} from './templates.mjs';

const TOKENS = ':root{--bg-000:#05060d}';

describe('buildFontFaces', () => {
  it('writes one rule per font, with its family, weight and file', () => {
    assert.equal(
      buildFontFaces([
        { family: 'Sora', weight: '400 600', url: 'data:font/woff2;base64,AA==' },
        { family: 'Chakra Petch', weight: '600', url: 'data:font/woff2;base64,BB==' }
      ]),
      "@font-face{font-family:'Sora';font-weight:400 600;src:url(data:font/woff2;base64,AA==) format('woff2')}\n" +
        "@font-face{font-family:'Chakra Petch';font-weight:600;src:url(data:font/woff2;base64,BB==) format('woff2')}"
    );
  });

  it('writes nothing for no font', () => {
    assert.equal(buildFontFaces([]), '');
  });
});

describe('buildDots', () => {
  it('centers each dot on its point, in its color and opacity', () => {
    assert.equal(
      buildDots([{ x: 10, y: 20, size: 4, color: 'red', opacity: 0.5 }]),
      '<i class="dust" style="left:8.0px;top:18.0px;width:4.0px;height:4.0px;background:red;box-shadow:0 0 8.0px red;opacity:0.50"></i>'
    );
  });

  it('writes one element per dot', () => {
    const dot = { x: 0, y: 0, size: 2, color: 'blue', opacity: 1 };

    assert.equal(buildDots([dot, dot, dot]).match(/<i /g).length, 3);
  });

  it('writes nothing for no dot', () => {
    assert.equal(buildDots([]), '');
  });
});

describe('buildBannerPage', () => {
  const page = buildBannerPage({
    tokens: TOKENS,
    fontFaces: '@font-face{}',
    logoSignImage: 'data:image/svg+xml;base64,SIGN',
    laptopImage: 'data:image/png;base64,LAPTOP',
    phoneImage: 'data:image/png;base64,PHONE',
    dust: '<i class="dust"></i>'
  });

  it('holds the tokens, the fonts, the name, the sentence and every feature', () => {
    for (const text of [TOKENS, '@font-face{}', 'Calculatrice', BANNER_TAGLINE]) {
      assert.ok(page.includes(text), text);
    }

    for (const { label, color } of BANNER_CHIPS) {
      assert.ok(page.includes(`<span class="chip" style="color:${color}">${label}</span>`), label);
    }
  });

  it('puts the logo sign before the name, in place of the former cyan dot', () => {
    assert.ok(
      page.includes(
        '<div class="title"><img src="data:image/svg+xml;base64,SIGN" alt="">Calculatrice</div>'
      )
    );
    assert.ok(!page.includes('.title i{'));
    assert.ok(!page.includes('--glow-cyan'));
  });

  it("sizes the sign and its space as the header's logo, scaled to the name of the banner", () => {
    assert.equal(BANNER_LOGO_SIGN_PX, 100.8);
    assert.equal(BANNER_LOGO_GAP_PX, 43.2);
    assert.ok(page.includes('gap:43.2px;'));
    assert.ok(page.includes('.title img{flex:none;width:100.8px;height:100.8px;margin:-10.4px 0}'));
  });

  it('shows the laptop, the phone and the dust in a frame of the size of the banner', () => {
    assert.ok(page.includes('<img src="data:image/png;base64,LAPTOP" alt="">'));
    assert.ok(page.includes('<img src="data:image/png;base64,PHONE" alt="">'));
    assert.ok(page.includes('<div id="c"><i class="dust"></i>'));
    assert.ok(page.includes(`#c{width:${BANNER_SIZE.width}px;height:${BANNER_SIZE.height}px}`));
  });
});

describe('buildPhonesPage', () => {
  it('sets the phones side by side in a frame that fits them', () => {
    const page = buildPhonesPage({ tokens: TOKENS, images: ['data:a', 'data:b', 'data:c'] });

    assert.equal(page.match(/<div class="phone">/g).length, 3);
    assert.ok(page.includes('<img src="data:b" alt="">'));
    assert.ok(page.includes(`#c{width:${3 * COMPOSED_PHONE_SIZE.width + 26}px;height:448px;`));
  });

  it('keeps only its padding for no phone', () => {
    const page = buildPhonesPage({ tokens: TOKENS, images: [] });

    assert.ok(!page.includes('<div class="phone">'));
    assert.ok(page.includes('#c{width:26px;height:448px;'));
  });
});
