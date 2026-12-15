// Pages that compose the captures of the app into the banner and the phones of the README, drawn
// with the tokens and the fonts of the app, and shown by Chromium, which screenshots them.

/** Size of the banner, in CSS pixels, captured at twice its density, as the designer drew it. */
export const BANNER_SIZE = Object.freeze({ width: 1280, height: 640 });

/** Size of a phone in the composition of the phones: half of the capture, in CSS pixels. */
export const COMPOSED_PHONE_SIZE = Object.freeze({ width: 195, height: 422 });

/** Margin between the phones and the edge of the composition of the phones, in CSS pixels. */
const PHONES_PADDING_PX = 13;

/** Font size of the name in the title of the banner, in CSS pixels. */
const BANNER_TITLE_FONT_SIZE_PX = 72;

/** Height of the line of the title of the banner, in CSS pixels. */
const BANNER_TITLE_LINE_HEIGHT_PX = 80;

/**
 * The logo of the header of the app, in CSS pixels, from the tokens: its sign (`logo-mark`), the
 * space before the name (`space-3`) and the size of the name (`fs-logo`).
 */
const HEADER_LOGO = Object.freeze({ signPx: 28, gapPx: 12, namePx: 20 });

/** How much larger the name of the banner is than the name of the header. */
const BANNER_TITLE_SCALE = BANNER_TITLE_FONT_SIZE_PX / HEADER_LOGO.namePx;

/** Size of the logo sign before the name of the banner, in CSS pixels: the header's, scaled up. */
export const BANNER_LOGO_SIGN_PX = HEADER_LOGO.signPx * BANNER_TITLE_SCALE;

/** Space between the logo sign and the name of the banner, in CSS pixels: the header's, scaled up. */
export const BANNER_LOGO_GAP_PX = HEADER_LOGO.gapPx * BANNER_TITLE_SCALE;

/**
 * Vertical margin of the sign, in CSS pixels, negative: the sign is taller than the line of the
 * title, which keeps the height of its line, so the name stays where it was.
 */
const BANNER_LOGO_SIGN_MARGIN_PX = (BANNER_TITLE_LINE_HEIGHT_PX - BANNER_LOGO_SIGN_PX) / 2;

/** The features of the banner, as its chips name them, each in the neon of its feature. */
export const BANNER_CHIPS = Object.freeze([
  { label: 'Particles', color: 'var(--neon-cyan)' },
  { label: 'Live sessions', color: 'var(--neon-magenta)' },
  { label: 'History & notes', color: 'var(--neon-amber)' },
  { label: 'Synced accounts', color: 'var(--neon-lime)' }
]);

/** The sentence of the banner, under its title. */
export const BANNER_TAGLINE =
  'A neon calculator where every key throws sparks. Share a calculation, keep your history, calculate together.';

/**
 * @typedef {object} FontFile
 * @property {string} family Name of the family, as the tokens name it.
 * @property {string} weight Weight, or range of weights of a variable font, such as `400 600`.
 * @property {string} url Its file, as a `data:` URL.
 */

/**
 * Writes the `@font-face` rules of the fonts of the app, which a composed page loads from `data:`
 * URLs.
 *
 * @param {readonly FontFile[]} fonts The fonts.
 * @returns {string} The CSS.
 */
export const buildFontFaces = fonts =>
  fonts
    .map(
      ({ family, weight, url }) =>
        `@font-face{font-family:'${family}';font-weight:${weight};src:url(${url}) format('woff2')}`
    )
    .join('\n');

/**
 * Writes the dots of dust of a composed page, each a glowing disc.
 *
 * @param {readonly import('./utils.mjs').Dot[]} dots The dots.
 * @returns {string} The HTML.
 */
export const buildDots = dots =>
  dots
    .map(({ x, y, size, color, opacity }) => {
      const left = (x - size / 2).toFixed(1);
      const top = (y - size / 2).toFixed(1);

      return `<i class="dust" style="left:${left}px;top:${top}px;width:${size.toFixed(1)}px;height:${size.toFixed(1)}px;background:${color};box-shadow:0 0 ${(size * 2).toFixed(1)}px ${color};opacity:${opacity.toFixed(2)}"></i>`;
    })
    .join('');

/** The head shared by the composed pages: the tokens, the fonts and a dark page. */
const buildHead = ({ tokens, fontFaces, style }) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
${tokens}
${fontFaces}
html,body{margin:0;background:var(--bg-000)}
#c{position:relative;overflow:hidden;background:var(--bg-000);color:var(--ink);font-family:'Sora',sans-serif;box-sizing:border-box}
#c *{box-sizing:border-box}
.dust{position:absolute;border-radius:50%}
img{display:block;width:100%;height:100%}
${style}
</style></head>`;

/**
 * Writes the page of the banner: the logo sign and the name of the app, its sentence and its
 * features on the left, the shared session on a laptop and on a phone on the right, over dust.
 *
 * @param {object} params
 * @param {string} params.tokens The CSS of the tokens of the app (`src/styles/tokens.css`).
 * @param {string} params.fontFaces The `@font-face` rules, from {@link buildFontFaces}.
 * @param {string} params.logoSignImage The sign of the logo, `calculatrice-signe.svg`, as a URL.
 * @param {string} params.laptopImage The capture of the laptop, 1,440 × 900, as a URL.
 * @param {string} params.phoneImage The capture of the phone, 390 × 844, as a URL.
 * @param {string} params.dust The dots of dust, from {@link buildDots}.
 * @returns {string} The HTML; its frame is the element `#c`.
 */
export const buildBannerPage = ({
  tokens,
  fontFaces,
  logoSignImage,
  laptopImage,
  phoneImage,
  dust
}) => {
  const chips = BANNER_CHIPS.map(
    ({ label, color }) => `<span class="chip" style="color:${color}">${label}</span>`
  ).join('');

  return `${buildHead({
    tokens,
    fontFaces,
    style: `#c{width:${BANNER_SIZE.width}px;height:${BANNER_SIZE.height}px}
.title{position:absolute;left:72px;top:140px;display:flex;align-items:center;gap:${BANNER_LOGO_GAP_PX.toFixed(1)}px;font-family:'Chakra Petch';font-weight:600;font-size:${BANNER_TITLE_FONT_SIZE_PX}px;line-height:${BANNER_TITLE_LINE_HEIGHT_PX}px;letter-spacing:.02em}
.title img{flex:none;width:${BANNER_LOGO_SIGN_PX.toFixed(1)}px;height:${BANNER_LOGO_SIGN_PX.toFixed(1)}px;margin:${BANNER_LOGO_SIGN_MARGIN_PX.toFixed(1)}px 0}
.tagline{position:absolute;left:72px;top:248px;width:480px;margin:0;font-size:24px;line-height:34px;color:var(--ink-muted)}
.chips{position:absolute;left:72px;top:384px;width:460px;display:flex;flex-wrap:wrap;gap:14px 12px}
.chip{font-weight:600;font-size:18px;line-height:24px;padding:7px 16px;border-radius:var(--radius-pill);border:1.5px solid currentColor;background:var(--bg-100)}
.laptop{position:absolute;left:700px;top:92px;width:540px;height:338px;border-radius:var(--radius-md);overflow:hidden;border:1.5px solid var(--line-strong);background:var(--bg-000)}
.phone{position:absolute;left:612px;top:232px;width:170px;height:366px;border-radius:var(--radius-lg);overflow:hidden;border:1.5px solid var(--line-strong);background:var(--bg-000)}`
  })}<body><div id="c">${dust}
<div class="title"><img src="${logoSignImage}" alt="">Calculatrice</div>
<p class="tagline">${BANNER_TAGLINE}</p>
<div class="chips">${chips}</div>
<div class="laptop"><img src="${laptopImage}" alt=""></div>
<div class="phone"><img src="${phoneImage}" alt=""></div>
</div></body></html>`;
};

/**
 * Writes the page of the phones: the captures side by side at half their size, in one frame.
 *
 * @param {object} params
 * @param {string} params.tokens The CSS of the tokens of the app (`src/styles/tokens.css`).
 * @param {readonly string[]} params.images The captures of the phone, 390 × 844, as URLs.
 * @returns {string} The HTML; its frame is the element `#c`.
 */
export const buildPhonesPage = ({ tokens, images }) => {
  const width = images.length * COMPOSED_PHONE_SIZE.width + 2 * PHONES_PADDING_PX;
  const height = COMPOSED_PHONE_SIZE.height + 2 * PHONES_PADDING_PX;
  const phones = images
    .map(image => `<div class="phone"><img src="${image}" alt=""></div>`)
    .join('');

  return `${buildHead({
    tokens,
    fontFaces: '',
    style: `#c{width:${width}px;height:${height}px;padding:${PHONES_PADDING_PX}px}
.frame{display:flex;height:100%;border-radius:var(--radius-md);overflow:hidden;outline:1px solid var(--line-strong)}
.phone{width:${COMPOSED_PHONE_SIZE.width}px;height:${COMPOSED_PHONE_SIZE.height}px}`
  })}<body><div id="c"><div class="frame">${phones}</div></div></body></html>`;
};
