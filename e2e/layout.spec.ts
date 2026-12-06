import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  CALCULATOR_NAME,
  LANDSCAPE_VIEWPORT,
  LAPTOP_VIEWPORT,
  NARROW_VIEWPORTS,
  VIEWPORTS
} from './constants';

// Keys of the keypad: four rows of four and a last row of three.
const KEY_COUNT = 19;

// The widest result of the engine, in its longest format (Q4 of `REPONSES.md`): it shows
// `9,99999998e+17`, 14 characters, and must step down rather than leave the screen.
const WIDEST_RESULT_KEYS = '999999999*999999999=';
const WIDEST_RESULT = '9,99999998e+17';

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

// Opens the app, waits until React has rendered the screen (see `smoke.spec.ts`) and returns the
// body of the calculator. It loads every font face of the page first: a text shows in its fallback
// font until its face is loaded (`font-display: swap`), and a measure taken then would be wrong.
const openCalculator = async (page: Page) => {
  await page.goto('/');

  const body = page.getByRole('region', { name: CALCULATOR_NAME });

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

// Returns the distance from the top of the viewport to the top of the locator.
const getTop = (locator: Locator) => locator.evaluate(element => element.getBoundingClientRect().y);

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

for (const viewport of [...VIEWPORTS, LANDSCAPE_VIEWPORT, ...NARROW_VIEWPORTS]) {
  test.describe(`at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport });

    test('fits the width of the viewport', async ({ page }) => {
      await openCalculator(page);

      const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);

      expect(scrollWidth, 'the page width').toBeLessThanOrEqual(viewport.width);
    });

    test('shows every key whole, on top of the page', async ({ page }) => {
      const body = await openCalculator(page);
      const keys = body.getByRole('button');

      await expect(keys).toHaveCount(KEY_COUNT);

      for (const key of await keys.all()) {
        const label = await key.textContent();

        await expect(key, `the key ${label}`).toBeInViewport({ ratio: 1 });
        expect(await isOnTop(key), `the key ${label} is on top`).toBe(true);
      }
    });

    test('shows the result and the link of the footer on top of the page', async ({ page }) => {
      const body = await openCalculator(page);
      const link = page.getByRole('contentinfo').getByRole('link');

      await expect(body.getByRole('status')).toBeInViewport({ ratio: 1 });
      expect(await isOnTop(body.getByRole('status')), 'the result is on top').toBe(true);
      await link.scrollIntoViewIfNeeded();
      await expect(link).toBeInViewport({ ratio: 1 });
      expect(await isOnTop(link), 'the link is on top').toBe(true);
    });

    test('keeps the widest result inside the screen', async ({ page }) => {
      const body = await openCalculator(page);
      const result = body.getByRole('status');

      await page.keyboard.type(WIDEST_RESULT_KEYS);

      await expect(result).toHaveText(WIDEST_RESULT);
      expect(await holds({ outer: body.locator('.e-screen'), inner: result })).toBe(true);
    });

    test('keeps the keys still while a calculation is typed', async ({ page }) => {
      const body = await openCalculator(page);
      const firstKey = body.getByRole('button').first();
      const restingTop = await getTop(firstKey);

      for (const keys of TYPED_STEPS) {
        await page.keyboard.type(keys);

        expect(await getTop(firstKey), `the keys after ${keys}`).toBeCloseTo(restingTop, 0);
      }
    });

    test('keeps the end of a long expression, after an ellipsis', async ({ page }) => {
      const body = await openCalculator(page);
      const expression = body.locator('.e-screen__expr');

      await page.keyboard.type(LONG_EXPRESSION_KEYS);

      await expect(expression).toHaveText(LONG_EXPRESSION_END);
      await expect(expression).toHaveCSS('text-overflow', EXPRESSION_OVERFLOW);
      expect(await holds({ outer: body.locator('.e-screen'), inner: expression })).toBe(true);
    });
  });
}

test.describe('with the keyboard focus on an armed operator', () => {
  test.use({ viewport: LAPTOP_VIEWPORT });

  test('keeps the focus ring of the other keys', async ({ page }) => {
    const body = await openCalculator(page);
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

test.describe('with forced colors', () => {
  test.use({ viewport: LAPTOP_VIEWPORT, colorScheme: 'dark' });

  test('outlines every key, since forced colors remove its border', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    const body = await openCalculator(page);

    for (const key of await body.getByRole('button').all()) {
      const label = await key.textContent();

      await expect(key, `the outline of the key ${label}`).toHaveCSS(
        'outline-style',
        FORCED_OUTLINE_STYLE
      );
    }
  });

  test('dashes the outline of an armed operator, unless it has the focus', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    const body = await openCalculator(page);
    const times = body.getByRole('button', { name: ARMED_OPERATOR_NAME });

    await page.keyboard.type(FIRST_OPERAND);
    await times.focus();
    await page.keyboard.press('Enter');

    await expect(times).toHaveCSS('outline-style', FORCED_OUTLINE_STYLE);

    await body.getByRole('button', { name: OTHER_DIGIT_NAME }).focus();

    await expect(times).toHaveCSS('outline-style', FORCED_ARMED_OUTLINE_STYLE);
  });
});
