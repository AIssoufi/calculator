import { expect, test, type Page } from '@playwright/test';
import { BURST_WATCH_MS, LANDSCAPE_VIEWPORT, LAPTOP_VIEWPORT } from './constants';
import { watchCanvas, type Box, type WatchedAreas } from './utils';

// The particles of the design system in the production build (« Particules et mouvement »): two
// canvases over the page, which draw nothing when the system asks for less motion, and never draw
// over the result while `=` clears its line, down the joint between the screen and the keys in
// landscape.

// Selectors of the canvas of the dust, under the calculator, and of the one of the bursts above it.
const AMBIENT_CANVAS = '.e-particles--ambient';
const FX_CANVAS = '.e-particles--fx';

// Selectors of the screen, of its result, of the keypad, right of the screen in landscape, and of
// the link of the footer, which bound the areas that the tests watch.
const SELECTORS = {
  screen: '.e-screen',
  result: '.e-screen__result',
  keys: '.e-keys',
  link: '.footer a'
};

// How long the sweep of `=` and its particles may last: `dur-sweep` (320 ms) and the longest life
// of its particles, `life-equals` × 1.1 (1,210 ms), with a margin.
const SWEEP_WATCH_MS = 1700;

/** Opens the calculator once its fonts are loaded. */
const openCalculator = async (page: Page) => {
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
};

/** Presses keys by their accessible names. */
const pressKeys = async ({ page, names }: { page: Page; names: string[] }) => {
  for (const name of names) {
    await page.getByRole('button', { name, exact: true }).click();
  }
};

/** Reads the boxes of the parts of the page that the tests watch, from the layout of the page. */
const readAreas = (page: Page) =>
  page.evaluate((selectors): WatchedAreas => {
    const getBox = (selector: string): Box | null => {
      const rect = document.querySelector(selector)?.getBoundingClientRect();

      return rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null;
    };
    const screen = getBox(selectors.screen);
    const result = getBox(selectors.result);
    const keys = getBox(selectors.keys);
    const screenRight = screen ? screen.x + screen.width : 0;
    const jointWidth = screen && keys ? keys.x - screenRight : 0;
    const resultArea =
      screen && result
        ? {
            x: screen.x,
            y: result.y,
            width: screen.width,
            height: screen.y + screen.height - result.y
          }
        : null;

    return {
      result: resultArea,
      link: getBox(selectors.link),
      joint:
        jointWidth > 0 ? { x: screenRight, y: 0, width: jointWidth, height: innerHeight } : null
    };
  }, SELECTORS);

test.use({ viewport: LAPTOP_VIEWPORT });

test.describe('with the effects on', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('draws the dust under the calculator, and a burst above it on a key press', async ({
    page
  }) => {
    await openCalculator(page);

    const dust = await watchCanvas({ page, selector: AMBIENT_CANVAS, durationMs: BURST_WATCH_MS });

    await pressKeys({ page, names: ['7'] });

    const burst = await watchCanvas({ page, selector: FX_CANVAS, durationMs: BURST_WATCH_MS });

    expect(dust.anywhere, 'the dust').toBeGreaterThan(0);
    expect(burst.anywhere, 'the burst of the digit').toBeGreaterThan(0);
  });

  test('never draws over the result while = clears its line', async ({ page }) => {
    await openCalculator(page);
    await pressKeys({ page, names: ['1', '2', 'Plus', '3'] });
    await page.waitForTimeout(SWEEP_WATCH_MS);
    await pressKeys({ page, names: ['Égal'] });

    const sweep = await watchCanvas({
      page,
      selector: FX_CANVAS,
      durationMs: SWEEP_WATCH_MS,
      areas: await readAreas(page)
    });

    expect(sweep.anywhere, 'the line and its particles').toBeGreaterThan(0);
    expect(sweep.result, 'the area of the result').toBe(0);
  });
});

test.describe('in landscape, with the effects on', () => {
  test.use({ viewport: LANDSCAPE_VIEWPORT, reducedMotion: 'no-preference' });

  test('clears the line down the joint, never over the result nor the footer link', async ({
    page
  }) => {
    await openCalculator(page);
    await pressKeys({ page, names: ['1', '2', 'Plus', '3'] });
    await page.waitForTimeout(SWEEP_WATCH_MS);
    await pressKeys({ page, names: ['Égal'] });

    const sweep = await watchCanvas({
      page,
      selector: FX_CANVAS,
      durationMs: SWEEP_WATCH_MS,
      areas: await readAreas(page)
    });

    expect(sweep.joint, 'the line down the joint').toBeGreaterThan(0);
    expect(sweep.result, 'the area of the result').toBe(0);
    expect(sweep.link, 'the link of the footer').toBe(0);
  });
});

test.describe('when the system asks for less motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('draws neither dust nor burst', async ({ page }) => {
    await openCalculator(page);
    await pressKeys({ page, names: ['7', 'Plus', '5', 'Égal'] });

    const dust = await watchCanvas({ page, selector: AMBIENT_CANVAS, durationMs: BURST_WATCH_MS });
    const bursts = await watchCanvas({ page, selector: FX_CANVAS, durationMs: BURST_WATCH_MS });

    expect(dust.anywhere, 'the dust').toBe(0);
    expect(bursts.anywhere, 'the bursts').toBe(0);
  });
});

test('hides the canvases from assistive technologies, from clicks and in forced colors', async ({
  page
}) => {
  await openCalculator(page);

  const canvases = page.locator('canvas');

  await expect(canvases).toHaveCount(2);

  for (const canvas of await canvases.all()) {
    await expect(canvas).toHaveAttribute('aria-hidden', 'true');
    await expect(canvas).toHaveCSS('pointer-events', 'none');
  }

  await page.emulateMedia({ forcedColors: 'active' });

  for (const canvas of await canvases.all()) {
    await expect(canvas).toBeHidden();
  }
});
