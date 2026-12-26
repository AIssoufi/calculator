import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  CALCULATOR_NAME,
  DESKTOP_VIEWPORT,
  ENGLISH_CALCULATOR_NAME,
  ENGLISH_LOCALE,
  KEY_SELECTOR,
  LANDSCAPE_VIEWPORT,
  LAPTOP_VIEWPORT,
  LAPTOP_WINDOW_VIEWPORTS,
  NARROW_VIEWPORTS,
  RESULT_SELECTOR,
  SMALL_LANDSCAPE_VIEWPORT,
  SMALL_PHONE_VIEWPORT,
  SMALLEST_LANDSCAPE_VIEWPORT,
  TWO_LINE_FOOTER_MAX_WIDTH,
  VIEWPORTS
} from './constants';
import {
  checkFooterLinks,
  getBox,
  overlap,
  readTokenColor,
  signInAsMockupUser,
  type Box
} from './utils';

// Keys of the keypad: four rows of four and a last row of three.
const KEY_COUNT = 19;

// The widest result of the engine, in its longest format: it shows `9,99999998e+17`, 14 characters,
// and must step down rather than leave the screen.
const WIDEST_RESULT_KEYS = '999999999*999999999=';
const WIDEST_RESULT = '9,99999998e+17';

// Results wider than that one: a negative integer of 16 digits, an integer of 15 digits and a number
// of 12 digits with an exponent. A small screen shrinks them under 28px rather than cut them (#451),
// in each language of the page, whose separators have widths of their own.
const LONG_RESULTS = [
  {
    keys: '0-80000000*100000000=',
    french: '−8 000 000 000 000 000',
    english: '−8,000,000,000,000,000'
  },
  {
    keys: '999999999*999999=',
    french: '999 998 999 000 001',
    english: '999,998,999,000,001'
  },
  {
    keys: '581450612*233*100000000*10000000=',
    french: '1,35477992596e+26',
    english: '1.35477992596e+26'
  }
];

// The languages of the page, with the browser that opens each one and the name of the calculator.
const PAGE_LANGUAGES = [
  { language: 'french', locale: 'fr-FR', name: CALCULATOR_NAME },
  { language: 'english', locale: ENGLISH_LOCALE, name: ENGLISH_CALCULATOR_NAME }
] as const;

// Small phones, in landscape and in portrait.
const LONG_RESULT_VIEWPORTS = [
  SMALLEST_LANDSCAPE_VIEWPORT,
  { width: 640, height: 360 },
  SMALL_LANDSCAPE_VIEWPORT,
  { width: 320, height: 568 },
  SMALL_PHONE_VIEWPORT
];

// Keys typed in turn while the test follows the place of the keys: an operator, which shows the
// expression, then a number of 9 digits, which takes result-md.
const TYPED_STEPS = ['2+', '123456789'];

// A calculation longer than any screen: five additions of a 9-digit number.
const LONG_EXPRESSION_KEYS = '123456789+'.repeat(5) + '=';

// How a long expression ends on the screen, and how its overflow is written.
const LONG_EXPRESSION_END = /\+ =$/;
const EXPRESSION_OVERFLOW = 'ellipsis';

// Distance in pixels by which a box may pass the one that holds it: the half pixel of the layout.
const LAYOUT_TOLERANCE = 0.5;

// Height of the tightened page between bp-short and bp-tall, in pixels, with the screen at the
// height of its tallest content.
const TIGHTENED_PAGE_HEIGHT = 642;

// The breakpoints of the layouts, in pixels, as the media queries write them: `bp-compact` of
// width, `bp-short` and `bp-tall` of height. A low window takes two columns when it is wider than
// `bp-short` too (#454).
const COMPACT_WIDTH = 600;
const SHORT_HEIGHT = 500;
const TWO_COLUMN_MIN_WIDTH = SHORT_HEIGHT + 1;
const TALL_HEIGHT = 836;

// Minimum height of the screen on each layout, its padding included: `display-min` on desktop and
// tablet; elsewhere the height of its tallest content, a line of expression above a result in
// result-xl (22, 4 and 68px), with the padding of the screen: `space-4` above and `space-3` below
// on the tightened desktop, `space-2` below on a phone, in portrait or landscape.
const SCREEN_MIN_HEIGHT = { desktop: '164px', tightened: '122px', phone: '102px' };

// The height of a key on a phone, `key-size-mobile`, and the least it may take, `hit-min`, in
// pixels.
const KEY_SIZE_MOBILE = 64;
const HIT_MIN = 44;

// Windows in landscape narrower than the smallest phone, from the first width of two columns, and the
// height of a key there. The author passes the screen, before the keys, so that the links of the
// footer take two lines from 501px wide, and the whole page fits the window (#482).
const NARROW_LANDSCAPE_WINDOWS = [
  { viewport: { width: TWO_COLUMN_MIN_WIDTH, height: 320 }, keyHeight: 51.2 },
  { viewport: { width: TWO_COLUMN_MIN_WIDTH, height: 384 }, keyHeight: KEY_SIZE_MOBILE },
  { viewport: { width: 512, height: 384 }, keyHeight: KEY_SIZE_MOBILE },
  { viewport: { width: 517, height: 384 }, keyHeight: KEY_SIZE_MOBILE },
  { viewport: { width: 540, height: 384 }, keyHeight: KEY_SIZE_MOBILE }
];

// Phones in landscape whose five rows of keys fit the window (CALC-34), and the height of a key
// there. The rows share the height of the window less 64px, four gaps of `space-3` and the
// margins of the page, `space-2` above and below: from 384px high, the keys keep
// `key-size-mobile`; lower, they lose height, down to `hit-min` at 284px.
const FITTING_LANDSCAPE_VIEWPORTS = [
  { viewport: LANDSCAPE_VIEWPORT, keyHeight: KEY_SIZE_MOBILE },
  { viewport: { width: LANDSCAPE_VIEWPORT.width, height: 384 }, keyHeight: KEY_SIZE_MOBILE },
  { viewport: { width: LANDSCAPE_VIEWPORT.width, height: 383 }, keyHeight: 63.8 },
  { viewport: SMALL_LANDSCAPE_VIEWPORT, keyHeight: 62.2 },
  { viewport: SMALLEST_LANDSCAPE_VIEWPORT, keyHeight: 51.2 },
  { viewport: { width: LANDSCAPE_VIEWPORT.width, height: 284 }, keyHeight: HIT_MIN },
  ...NARROW_LANDSCAPE_WINDOWS
];

// Windows in landscape too low for five rows of keys at `hit-min`: the keys keep it, and the page
// scrolls.
const SCROLLED_LANDSCAPE_VIEWPORTS = [
  { width: LANDSCAPE_VIEWPORT.width, height: 283 },
  { width: LANDSCAPE_VIEWPORT.width, height: 200 }
];

// The narrowest windows of two columns, the highest one and one as low as a small phone (#454).
const NARROWEST_LANDSCAPE_VIEWPORTS = [
  { width: TWO_COLUMN_MIN_WIDTH, height: SHORT_HEIGHT },
  { width: TWO_COLUMN_MIN_WIDTH, height: 320 }
];

// Low windows at most `bp-short` wide: a phone zoomed or beside another app. They keep the column of
// a phone in portrait, and scroll down (#454). The screen is as wide as the page less its margins,
// `space-4` on each side, and four keys share that width less three gaps of `space-3`.
const ONE_COLUMN_WINDOWS = [
  { viewport: { width: 320, height: 256 }, screenWidth: 288, keyWidth: 63 },
  { viewport: { width: 320, height: 480 }, screenWidth: 288, keyWidth: 63 },
  { viewport: { width: 360, height: 480 }, screenWidth: 328, keyWidth: 73 },
  { viewport: { width: 375, height: SHORT_HEIGHT }, screenWidth: 343, keyWidth: 76.75 },
  { viewport: { width: 400, height: 400 }, screenWidth: 368, keyWidth: 83 },
  { viewport: { width: 480, height: 320 }, screenWidth: 448, keyWidth: 103 },
  { viewport: { width: SHORT_HEIGHT, height: SHORT_HEIGHT }, screenWidth: 468, keyWidth: 108 }
];

// Distance in pixels kept from the width at which the author goes to the second line, which depends
// on a tenth of a pixel of the font.
const FOOTER_WRAP_MARGIN = 10;

// How the footer places its three links on each layout (#415, #416): how many stand on each line,
// where the lines stand (in the middle of the page, at the left edge of the screen, or with the
// author apart, at the right edge of the page), and whether « Code source » shows the GitHub logo.
// The height of a key goes with it: the footer takes its second line from the screen, or makes the
// page scroll, and never from the keys.
const FOOTER_LAYOUTS = [
  {
    viewport: { width: 320, height: 568 },
    lineSizes: [1, 2],
    alignment: 'center',
    isLogoShown: true,
    keyHeight: KEY_SIZE_MOBILE
  },
  {
    viewport: { width: 390, height: 844 },
    lineSizes: [2, 1],
    alignment: 'center',
    isLogoShown: true,
    keyHeight: KEY_SIZE_MOBILE
  },
  {
    viewport: { width: TWO_LINE_FOOTER_MAX_WIDTH - FOOTER_WRAP_MARGIN, height: 844 },
    lineSizes: [2, 1],
    alignment: 'center',
    isLogoShown: true,
    keyHeight: KEY_SIZE_MOBILE
  },
  {
    viewport: { width: TWO_LINE_FOOTER_MAX_WIDTH + FOOTER_WRAP_MARGIN, height: 844 },
    lineSizes: [3],
    alignment: 'center',
    isLogoShown: true,
    keyHeight: KEY_SIZE_MOBILE
  },
  ...NARROW_LANDSCAPE_WINDOWS.map(({ viewport, keyHeight }) => ({
    viewport,
    lineSizes: [1, 2],
    alignment: 'left',
    isLogoShown: false,
    keyHeight
  })),
  {
    viewport: SMALLEST_LANDSCAPE_VIEWPORT,
    lineSizes: [1, 2],
    alignment: 'left',
    isLogoShown: false,
    keyHeight: 51.2
  },
  {
    viewport: SMALL_LANDSCAPE_VIEWPORT,
    lineSizes: [1, 2],
    alignment: 'left',
    isLogoShown: true,
    keyHeight: 62.2
  },
  {
    viewport: LANDSCAPE_VIEWPORT,
    lineSizes: [2, 1],
    alignment: 'left',
    isLogoShown: true,
    keyHeight: KEY_SIZE_MOBILE
  },
  {
    viewport: { width: 768, height: 1024 },
    lineSizes: [3],
    alignment: 'authorApart',
    isLogoShown: true,
    keyHeight: 72
  },
  {
    viewport: DESKTOP_VIEWPORT,
    lineSizes: [3],
    alignment: 'authorApart',
    isLogoShown: true,
    keyHeight: 72
  }
];

// Room between the text of a link of the footer and its focus ring, `space-2`, in pixels: the box of
// a link passes the edges of the footer by it, and its text stands on them.
const FOOTER_LINK_PADDING = 8;

// The least room between the texts of two links on the same line, `space-4`, in pixels.
const FOOTER_LINK_MIN_GAP = 16;

// Digits after the decimal point to which the size of a key is compared, the layout rounding to 1/64
// of a pixel.
const KEY_SIZE_DIGITS = 1;

// The token of the background of a key under the pointer, and the one that = keeps there.
const HOVER_BACKGROUND_TOKEN = '--bg-300';
const EQUALS_BACKGROUND_TOKEN = '--amber-soft';

// The outline that forced colors give every key, whose border they remove, and the one of an
// armed operator, so that it never passes for the focused key.
const FORCED_OUTLINE_STYLE = 'solid';
const FORCED_ARMED_OUTLINE_STYLE = 'dashed';

// The digit typed before an operator, so that the operator stays armed, the operator the tests
// arm, another operator and a digit that take the focus from it.
const FIRST_OPERAND = '2';
const ARMED_OPERATOR_NAME = 'Multiplier';
const OTHER_OPERATOR_NAME = 'Plus';
const OTHER_DIGIT_NAME = '7';

// The phones where the header has the least room (CALC-432), and whether the name of the logo fits
// beside its sign there. In landscape it leaves the sign alone up to about 690px wide: the tests
// stay 10px away from that width, which depends on a tenth of a pixel of the font.
const PHONE_HEADERS = [
  { viewport: { width: 320, height: 568 }, isNameShown: true },
  { viewport: { width: 390, height: 844 }, isNameShown: true },
  { viewport: SMALLEST_LANDSCAPE_VIEWPORT, isNameShown: false },
  { viewport: SMALL_LANDSCAPE_VIEWPORT, isNameShown: false },
  { viewport: { width: 680, height: 375 }, isNameShown: false },
  { viewport: { width: 700, height: 375 }, isNameShown: true },
  { viewport: LANDSCAPE_VIEWPORT, isNameShown: true }
];

// The result of a cleared calculation.
const CLEARED_RESULT = '0';

// The tools of the header of a phone, in order, signed in or not: the history sheet holds the
// account.
const TOOLS_NAME = 'Outils';
const PHONE_TOOL_NAMES = ['Calculer à plusieurs', 'Réglages', 'Historique'];

// The key =, which keeps its amber background under the pointer.
const EQUALS_NAME = 'Égal';

/** Parameters of {@link openCalculator}. */
interface OpenCalculatorParams {
  /** The page of the test. */
  page: Page;
  /**
   * Name of the region of the calculator, in the language of the page.
   *
   * @default the name in French
   */
  name?: string;
}

// Opens the app, waits until React has rendered the screen (see `smoke.spec.ts`) and returns the
// body of the calculator. It loads every font face of the page first: a text shows in its fallback
// font until its face is loaded (`font-display: swap`), and a measure taken then would be wrong.
const openCalculator = async ({ page, name = CALCULATOR_NAME }: OpenCalculatorParams) => {
  await page.goto('/');

  const body = page.getByRole('region', { name });

  await expect(body.getByRole('status')).toBeVisible();
  await page.evaluate(() => Promise.all([...document.fonts].map(fontFace => fontFace.load())));

  return body;
};

// Tells whether the element under the center of the locator is the locator itself, or one of its
// descendants: false when a part of the page covers it.
const isOnTop = (locator: Locator) =>
  locator.evaluate(element => {
    const { left, top, width, height } = element.getBoundingClientRect();
    const topElement = document.elementFromPoint(left + width / 2, top + height / 2);

    return topElement !== null && element.contains(topElement);
  });

// Waits until the transitions of the locator, such as the change of its background, are over.
const waitForTransitions = (locator: Locator) =>
  locator.evaluate(element =>
    Promise.all(element.getAnimations().map(animation => animation.finished))
  );

// Gives the minimum height of the screen at a viewport: a phone is at most `bp-compact` wide or
// `bp-short` high, in portrait or in landscape; a desktop or a tablet tightens below `bp-tall`.
const getScreenMinHeight = ({ width, height }: { width: number; height: number }) => {
  const isPhone = width <= COMPACT_WIDTH || height <= SHORT_HEIGHT;
  if (isPhone) {
    return SCREEN_MIN_HEIGHT.phone;
  }

  const isTightened = height < TALL_HEIGHT;

  return isTightened ? SCREEN_MIN_HEIGHT.tightened : SCREEN_MIN_HEIGHT.desktop;
};

// Returns the distance from the top of the viewport to the top of the locator.
const getTop = (locator: Locator) => locator.evaluate(element => element.getBoundingClientRect().y);

// Gives the place of each element in the window, in pixels.
const getPlaces = (locator: Locator) =>
  locator.evaluateAll(elements =>
    elements.map(element => {
      const { x, y } = element.getBoundingClientRect();

      return { x, y };
    })
  );

// Gives the width of the content that an element cuts, in pixels: 0 when it shows the whole of it.
const getCutWidth = (locator: Locator) =>
  locator.evaluate(element => element.scrollWidth - element.clientWidth);

// Tells whether the inner box of the locator holds the box of the other one, to the half pixel of
// the layout.
const holds = async ({ outer, inner }: { outer: Locator; inner: Locator }) => {
  const [outerBox, innerBox] = await Promise.all([outer.boundingBox(), inner.boundingBox()]);
  if (outerBox === null || innerBox === null) {
    return false;
  }

  return (
    innerBox.x >= outerBox.x - LAYOUT_TOLERANCE &&
    innerBox.y >= outerBox.y - LAYOUT_TOLERANCE &&
    innerBox.x + innerBox.width <= outerBox.x + outerBox.width + LAYOUT_TOLERANCE &&
    innerBox.y + innerBox.height <= outerBox.y + outerBox.height + LAYOUT_TOLERANCE
  );
};

// Tells whether a window has the layout of a phone in landscape, the screen on the left of the keys:
// at most `bp-short` high, and wider than it (#454).
const hasTwoColumns = ({ width, height }: { width: number; height: number }) =>
  width >= TWO_COLUMN_MIN_WIDTH && height <= SHORT_HEIGHT;

// Tells whether a window is too low for the only column of its page, which then scrolls down.
const scrollsOneColumn = ({ width, height }: { width: number; height: number }) =>
  width < TWO_COLUMN_MIN_WIDTH && height <= SHORT_HEIGHT;

// Gives the boxes of the keys, in the order of the page.
const getKeyBoxes = async (body: Locator) =>
  Promise.all((await body.locator(KEY_SELECTOR).all()).map(getBox));

// Tells whether two of the boxes share a part of the page.
const hasOverlap = (boxes: Box[]) =>
  boxes.some((first, index) => boxes.slice(index + 1).some(second => overlap({ first, second })));

// Gives the right edge that the header of a phone may not pass: the keys in landscape, and in
// portrait the margin of the page, as wide as the one on its left.
const getHeaderLimit = async (page: Page) => {
  const viewport = page.viewportSize() ?? LANDSCAPE_VIEWPORT;
  if (hasTwoColumns(viewport)) {
    return (await getBox(page.locator(KEY_SELECTOR).first())).x;
  }

  return viewport.width - (await getBox(page.getByRole('banner'))).x;
};

// Every screen size the layout is checked at.
const LAYOUT_VIEWPORTS = [
  ...VIEWPORTS,
  ...LAPTOP_WINDOW_VIEWPORTS,
  LANDSCAPE_VIEWPORT,
  SMALL_LANDSCAPE_VIEWPORT,
  SMALLEST_LANDSCAPE_VIEWPORT,
  ...NARROWEST_LANDSCAPE_VIEWPORTS,
  ...NARROW_VIEWPORTS,
  ...ONE_COLUMN_WINDOWS.map(({ viewport }) => viewport)
];

// Sizes on each side of the breakpoints of the layouts, where the minimum height of the screen
// changes: `bp-compact` of width, `bp-short` and `bp-tall` of height.
const BREAKPOINT_VIEWPORTS = [
  { width: COMPACT_WIDTH, height: TALL_HEIGHT },
  { width: COMPACT_WIDTH + 1, height: TALL_HEIGHT },
  { width: LANDSCAPE_VIEWPORT.width, height: SHORT_HEIGHT },
  { width: LANDSCAPE_VIEWPORT.width, height: SHORT_HEIGHT + 1 },
  { width: LAPTOP_VIEWPORT.width, height: TALL_HEIGHT - 1 },
  { width: LAPTOP_VIEWPORT.width, height: TALL_HEIGHT }
];

// Laptop windows at least as high as the tightened page, header and footer included: the whole page
// fits them, without scrolling.
const UNSCROLLED_VIEWPORTS = [LAPTOP_VIEWPORT, ...LAPTOP_WINDOW_VIEWPORTS].filter(
  ({ height }) => height >= TIGHTENED_PAGE_HEIGHT
);

for (const viewport of [...LAYOUT_VIEWPORTS, ...BREAKPOINT_VIEWPORTS]) {
  test.describe(`the screen at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('has the minimum height of its layout', async ({ page }) => {
      const body = await openCalculator({ page });

      await expect(body.locator('.e-screen')).toHaveCSS('min-height', getScreenMinHeight(viewport));
    });
  });
}

for (const viewport of UNSCROLLED_VIEWPORTS) {
  test.describe(`in a laptop window of ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('fits the whole page in the window, without scrolling', async ({ page }) => {
      await openCalculator({ page });

      const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);

      expect(scrollHeight, 'the page height').toBeLessThanOrEqual(viewport.height);
    });
  });
}

for (const { viewport, keyHeight } of FITTING_LANDSCAPE_VIEWPORTS) {
  test.describe(`on a phone in landscape at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('fits every key and the whole page in the window, without scrolling', async ({ page }) => {
      const body = await openCalculator({ page });
      const keys = body.locator(KEY_SELECTOR);

      await expect(keys).toHaveCount(KEY_COUNT);

      for (const key of await keys.all()) {
        const label = await key.textContent();
        const box = await key.boundingBox();

        await expect(key, `the key ${label}`).toBeInViewport({ ratio: 1 });
        expect(box?.height, `the height of the key ${label}`).toBeCloseTo(
          keyHeight,
          KEY_SIZE_DIGITS
        );
      }

      const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);

      expect(scrollHeight, 'the page height').toBeLessThanOrEqual(viewport.height);
    });
  });
}

for (const viewport of SCROLLED_LANDSCAPE_VIEWPORTS) {
  test.describe(`in a window in landscape at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('keeps the keys at hit-min, and scrolls the page to the last row', async ({ page }) => {
      const body = await openCalculator({ page });
      const keys = body.locator(KEY_SELECTOR);
      const equals = body.getByRole('button', { name: EQUALS_NAME });

      for (const key of await keys.all()) {
        const box = await key.boundingBox();

        expect(box?.height, `the height of the key ${await key.textContent()}`).toBe(HIT_MIN);
      }

      const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);

      expect(scrollHeight, 'the page height').toBeGreaterThan(viewport.height);
      await equals.scrollIntoViewIfNeeded();
      await expect(equals).toBeInViewport({ ratio: 1 });
    });
  });
}

for (const { viewport, screenWidth, keyWidth } of ONE_COLUMN_WINDOWS) {
  test.describe(`in a low window of ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('keeps the column of a phone in portrait, the keys under the screen (#454)', async ({
      page
    }) => {
      const body = await openCalculator({ page });
      const screen = await getBox(body.locator('.e-screen'));
      const keys = await getKeyBoxes(body);

      expect(keys).toHaveLength(KEY_COUNT);
      expect(screen.width, 'the width of the screen').toBeCloseTo(screenWidth, KEY_SIZE_DIGITS);
      expect(keys[0].width, 'the width of a key').toBeCloseTo(keyWidth, KEY_SIZE_DIGITS);
      for (const key of keys) {
        expect(key.height, 'the height of a key').toBeCloseTo(KEY_SIZE_MOBILE, KEY_SIZE_DIGITS);
        expect(key.y, 'the top of a key').toBeGreaterThanOrEqual(screen.y + screen.height);
      }
      expect(hasOverlap(keys), 'a key over another').toBe(false);
    });
  });
}

for (const viewport of [...NARROWEST_LANDSCAPE_VIEWPORTS, SMALLEST_LANDSCAPE_VIEWPORT]) {
  test.describe(`in a narrow window in landscape of ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('has two columns, the keys on the right of the screen (#454)', async ({ page }) => {
      const body = await openCalculator({ page });
      const screen = await getBox(body.locator('.e-screen'));
      const keys = await getKeyBoxes(body);

      expect(keys).toHaveLength(KEY_COUNT);
      for (const key of keys) {
        expect(key.x, 'the left of a key').toBeGreaterThanOrEqual(screen.x + screen.width);
        expect(key.width, 'the width of a key').toBeGreaterThanOrEqual(HIT_MIN);
        expect(key.height, 'the height of a key').toBeGreaterThanOrEqual(HIT_MIN);
      }
      expect(hasOverlap(keys), 'a key over another').toBe(false);
    });
  });
}

test.describe('in the narrowest and lowest window in landscape', () => {
  test.use({ viewport: NARROW_LANDSCAPE_WINDOWS[0].viewport });

  // With a third line of links, the screen lost the height that lays « Pourquoi ? » above the
  // expression, and « 2 + 3 × 4 = » lost its start.
  test('shows the whole expression of a short calculation (#482)', async ({ page }) => {
    const body = await openCalculator({ page });
    const expression = body.locator('.e-screen__expr');

    await page.keyboard.type('2+3*4=');
    await expect(body.getByRole('status')).toHaveText('20');
    await expect(body.getByRole('button', { name: 'Pourquoi' })).toBeVisible();

    const { textWidth, lineWidth } = await expression.evaluate(element => ({
      textWidth: element.scrollWidth,
      lineWidth: element.clientWidth
    }));

    expect(textWidth, 'the width of the expression').toBeLessThanOrEqual(lineWidth);
  });
});

for (const viewport of LAYOUT_VIEWPORTS) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('fits the width of the viewport', async ({ page }) => {
      await openCalculator({ page });

      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);

      expect(scrollWidth, 'the page width').toBeLessThanOrEqual(viewport.width);
    });

    test('shows every key whole, on top of the page', async ({ page }) => {
      const body = await openCalculator({ page });
      const keys = body.locator(KEY_SELECTOR);

      await expect(keys).toHaveCount(KEY_COUNT);

      for (const key of await keys.all()) {
        const label = await key.textContent();

        if (scrollsOneColumn(viewport)) {
          await key.scrollIntoViewIfNeeded();
        }

        await expect(key, `the key ${label}`).toBeInViewport({ ratio: 1 });
        expect(await isOnTop(key), `the key ${label} is on top`).toBe(true);
      }
    });

    test('shows the result and the links of the footer on top of the page', async ({ page }) => {
      const body = await openCalculator({ page });

      await expect(body.getByRole('status')).toBeInViewport({ ratio: 1 });
      // The transparent button « Copier le résultat » lies over the result, inside its line.
      expect(await isOnTop(body.locator('.e-screen__result-line')), 'the result is on top').toBe(
        true
      );

      for (const link of await page.getByRole('contentinfo').getByRole('link').all()) {
        const label = await link.textContent();

        await link.scrollIntoViewIfNeeded();
        await expect(link, `the link ${label}`).toBeInViewport({ ratio: 1 });
        expect(await isOnTop(link), `the link ${label} is on top`).toBe(true);
      }
    });

    test('keeps the widest result inside the screen', async ({ page }) => {
      const body = await openCalculator({ page });
      const result = body.getByRole('status');

      await page.keyboard.type(WIDEST_RESULT_KEYS);

      await expect(result).toHaveText(WIDEST_RESULT);
      expect(await holds({ outer: body.locator('.e-screen'), inner: result })).toBe(true);
    });

    test('keeps the keys still while a calculation is typed', async ({ page }) => {
      const body = await openCalculator({ page });
      const firstKey = body.locator(KEY_SELECTOR).first();
      const restingTop = await getTop(firstKey);

      for (const keys of TYPED_STEPS) {
        await page.keyboard.type(keys);

        expect(await getTop(firstKey), `the keys after ${keys}`).toBeCloseTo(restingTop, 0);
      }
    });

    test('keeps the end of a long expression, after an ellipsis', async ({ page }) => {
      const body = await openCalculator({ page });
      const expression = body.locator('.e-screen__expr');

      await page.keyboard.type(LONG_EXPRESSION_KEYS);

      await expect(expression).toHaveText(LONG_EXPRESSION_END);
      await expect(expression).toHaveCSS('text-overflow', EXPRESSION_OVERFLOW);
      expect(await holds({ outer: body.locator('.e-screen'), inner: expression })).toBe(true);
    });
  });
}

for (const viewport of LONG_RESULT_VIEWPORTS) {
  for (const { language, locale, name } of PAGE_LANGUAGES) {
    test.describe(`a long result at ${viewport.width}x${viewport.height}, in ${language}`, () => {
      test.use({ viewport, locale });

      test('is never cut, and leaves the keys in place', async ({ page }) => {
        const body = await openCalculator({ page, name });
        const resultLine = body.locator(RESULT_SELECTOR);
        const keys = body.locator(KEY_SELECTOR);

        await expect(resultLine).toHaveText('0');
        const restingPlaces = await getPlaces(keys);

        for (const { keys: typedKeys, [language]: result } of LONG_RESULTS) {
          await page.keyboard.press('Escape');
          await page.keyboard.type(typedKeys);

          await expect(resultLine).toHaveText(result);
          expect(await getCutWidth(resultLine), `the part of ${result} cut`).toBe(0);
          // Polled, since a key that was just pressed moves until its effect ends.
          await expect
            .poll(() => getPlaces(keys), { message: `the keys under ${result}` })
            .toEqual(restingPlaces);
        }
      });
    });
  }
}

for (const { viewport, isNameShown } of PHONE_HEADERS) {
  for (const isSignedIn of [false, true]) {
    const account = isSignedIn ? 'signed in' : 'signed out';

    test.describe(`the header of a phone at ${viewport.width}x${viewport.height}, ${account}`, () => {
      test.use({ viewport });

      test.beforeEach(async ({ page }) => {
        if (isSignedIn) {
          await signInAsMockupUser(page);
        }
      });

      test('keeps its tools whole, named and pressable, clear of the margin and the keys', async ({
        page
      }) => {
        await openCalculator({ page });

        const tools = page.getByRole('navigation', { name: TOOLS_NAME }).getByRole('button');
        const limit = await getHeaderLimit(page);
        const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);

        expect(scrollWidth, 'the page width').toBeLessThanOrEqual(viewport.width);
        await expect(tools).toHaveCount(PHONE_TOOL_NAMES.length);

        for (const [index, name] of PHONE_TOOL_NAMES.entries()) {
          const tool = tools.nth(index);
          const box = await getBox(tool);

          await expect(tool).toHaveAccessibleName(name);
          expect(box.width, `the width of ${name}`).toBeGreaterThanOrEqual(HIT_MIN);
          expect(box.height, `the height of ${name}`).toBeGreaterThanOrEqual(HIT_MIN);
          expect(box.x + box.width, `the right edge of ${name}`).toBeLessThanOrEqual(
            limit + LAYOUT_TOLERANCE
          );
          expect(await isOnTop(tool), `${name} is on top`).toBe(true);
        }
      });

      test('shows the name of the logo whole or not at all, and keeps it as the heading', async ({
        page
      }) => {
        await openCalculator({ page });

        const heading = page.getByRole('heading', { level: 1, name: CALCULATOR_NAME });

        await expect(heading).toHaveCount(1);
        await (isNameShown
          ? expect(heading).toBeInViewport({ ratio: 1 })
          : expect(heading).not.toBeInViewport());
      });

      test('clears the calculation with a press in the middle of C', async ({ page }) => {
        const body = await openCalculator({ page });
        const clearKey = await getBox(body.locator(KEY_SELECTOR).first());

        await page.keyboard.type(FIRST_OPERAND);
        await expect(body.getByRole('status')).toHaveText(FIRST_OPERAND);
        // A press at a point of the page, which goes to whatever covers the key.
        await page.mouse.click(clearKey.x + clearKey.width / 2, clearKey.y + clearKey.height / 2);

        await expect(body.getByRole('status')).toHaveText(CLEARED_RESULT);
      });
    });
  }
}

// Sorts the boxes of the links of the footer by line, from the top one down, each line in order.
const groupByLine = (boxes: readonly Box[]): Box[][] =>
  [...new Set(boxes.map(({ y }) => y))].map(top => boxes.filter(({ y }) => y === top));

test('links to the project, its source code, then its author, the last stop of Tab', async ({
  page
}) => {
  await openCalculator({ page });

  await checkFooterLinks(page);
});

for (const { viewport, lineSizes, alignment, isLogoShown, keyHeight } of FOOTER_LAYOUTS) {
  test.describe(`the footer at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('places its links as its layout does, pressable, and leaves the keys their height', async ({
      page
    }) => {
      const body = await openCalculator({ page });
      const links = page.getByRole('contentinfo').getByRole('link');
      const boxes = await Promise.all((await links.all()).map(getBox));
      const footer = await getBox(page.getByRole('contentinfo'));
      const key = await getBox(body.locator(KEY_SELECTOR).first());
      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      const lines = groupByLine(boxes);

      expect(scrollWidth, 'the page width').toBeLessThanOrEqual(viewport.width);
      expect(footer.height, 'the height of the footer').toBe(lineSizes.length * HIT_MIN);
      expect(
        lines.map(line => line.length),
        'the links on each line'
      ).toEqual(lineSizes);
      await expect(links.locator('svg:visible')).toHaveCount(isLogoShown ? 1 : 0);
      expect(key.height, 'the height of a key').toBeCloseTo(keyHeight, KEY_SIZE_DIGITS);

      for (const [lineIndex, line] of lines.entries()) {
        const left = line[0].x;
        const right = line[line.length - 1].x + line[line.length - 1].width;

        for (const [index, link] of line.entries()) {
          expect(link.height, 'the height of a link').toBe(HIT_MIN);
          expect(link.y - footer.y, 'the top of a link').toBe(lineIndex * HIT_MIN);

          if (index > 0) {
            const previous = line[index - 1];
            const boxGap = link.x - (previous.x + previous.width);

            expect(
              boxGap + 2 * FOOTER_LINK_PADDING,
              'the room between two texts'
            ).toBeGreaterThanOrEqual(FOOTER_LINK_MIN_GAP - LAYOUT_TOLERANCE);
          }
        }

        if (alignment === 'center') {
          expect((left + right) / 2, 'the middle of the line').toBeCloseTo(viewport.width / 2, 0);
        } else {
          expect(left, 'the left edge of the line').toBe(footer.x - FOOTER_LINK_PADDING);
        }

        if (hasTwoColumns(viewport)) {
          expect(right, 'the right edge of the line, before the keys').toBeLessThan(key.x);
        }

        if (alignment === 'authorApart') {
          expect(right, 'the right edge of the author').toBeCloseTo(
            footer.x + footer.width + FOOTER_LINK_PADDING,
            0
          );
        }

        expect(left, 'the left edge of the line').toBeGreaterThanOrEqual(0);
        expect(right, 'the right edge of the line').toBeLessThanOrEqual(viewport.width);
      }
    });
  });
}

test.describe('with the keyboard focus on an armed operator', () => {
  test.use({ viewport: LAPTOP_VIEWPORT });

  test('keeps the focus ring of the other keys', async ({ page }) => {
    const body = await openCalculator({ page });
    const times = body.getByRole('button', { name: ARMED_OPERATOR_NAME });
    const plus = body.getByRole('button', { name: OTHER_OPERATOR_NAME });

    await plus.focus();

    const focusRing = await plus.evaluate(key => getComputedStyle(key).boxShadow);

    await page.keyboard.type(FIRST_OPERAND);
    await times.focus();
    await page.keyboard.press('Enter');

    await expect(times).toHaveClass(/is-armed/);
    await expect(times).toHaveCSS('box-shadow', focusRing);
  });
});

test.describe('under the pointer', () => {
  test.use({ viewport: LAPTOP_VIEWPORT });

  test('lights the other keys, and keeps the amber background of =', async ({ page }) => {
    const body = await openCalculator({ page });
    const digit = body.getByRole('button', { name: OTHER_DIGIT_NAME });
    const equals = body.getByRole('button', { name: EQUALS_NAME });
    const hoverBackground = await readTokenColor({ page, token: HOVER_BACKGROUND_TOKEN });
    const equalsBackground = await readTokenColor({ page, token: EQUALS_BACKGROUND_TOKEN });

    await digit.hover();
    await waitForTransitions(digit);
    await expect(digit).toHaveCSS('background-color', hoverBackground);
    await equals.hover();
    await waitForTransitions(equals);

    await expect(equals).toHaveCSS('background-color', equalsBackground);
  });
});

test.describe('with forced colors', () => {
  test.use({ viewport: LAPTOP_VIEWPORT, colorScheme: 'dark' });

  test('outlines every key, since forced colors remove its border', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    const body = await openCalculator({ page });

    for (const key of await body.locator(KEY_SELECTOR).all()) {
      const label = await key.textContent();

      await expect(key, `the outline of the key ${label}`).toHaveCSS(
        'outline-style',
        FORCED_OUTLINE_STYLE
      );
    }
  });

  test('dashes the outline of an armed operator, unless it has the focus', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    const body = await openCalculator({ page });
    const times = body.getByRole('button', { name: ARMED_OPERATOR_NAME });

    await page.keyboard.type(FIRST_OPERAND);
    await times.focus();
    await page.keyboard.press('Enter');

    await expect(times).toHaveCSS('outline-style', FORCED_OUTLINE_STYLE);

    await body.getByRole('button', { name: OTHER_DIGIT_NAME }).focus();

    await expect(times).toHaveCSS('outline-style', FORCED_ARMED_OUTLINE_STYLE);
  });
});
