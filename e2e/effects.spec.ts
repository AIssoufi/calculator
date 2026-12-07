import { expect, test, type Page } from '@playwright/test';
import { LANDSCAPE_VIEWPORT, LAPTOP_VIEWPORT } from './constants';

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

// Channels of a pixel in the data of a canvas (red, green, blue and alpha), and the alpha one.
const RGBA_CHANNEL_COUNT = 4;
const ALPHA_CHANNEL = 3;

// How long the sweep of `=` and its particles may last: `dur-sweep` (320 ms) and the longest life
// of its particles, `life-equals` × 1.1 (1,210 ms), with a margin.
const SWEEP_WATCH_MS = 1700;

// How long the test waits for a burst to show on its canvas.
const BURST_WATCH_MS = 300;

/** A box of the viewport, in CSS pixels. */
interface Box {
  /** Distance from the left edge. */
  x: number;
  /** Distance from the top edge. */
  y: number;
  /** Width. */
  width: number;
  /** Height. */
  height: number;
}

/** Parts of the page that a test watches on a canvas, each `null` when it is missing. */
interface WatchedAreas {
  /** The area of the result: the width of the screen, from the top of the result to its bottom. */
  result: Box | null;
  /** The link of the footer. */
  link: Box | null;
  /**
   * The gap between the screen and the keys, over the height of the page, when the keys stand
   * right of the screen; `null` when they stand under it.
   */
  joint: Box | null;
}

/** Highest alpha that a canvas drew over each watched area and anywhere, out of 255. */
type DrawnAlphas = Record<keyof WatchedAreas | 'anywhere', number>;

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

/**
 * Watches a canvas frame after frame for a time, and gives the highest alpha it drew over each
 * area and anywhere: -1 for an area missing from the page, or for a canvas missing.
 */
const watchCanvas = ({
  page,
  selector,
  durationMs,
  areas = { result: null, link: null, joint: null }
}: {
  page: Page;
  selector: string;
  durationMs: number;
  areas?: WatchedAreas;
}) =>
  page.evaluate(
    ({ selector, durationMs, areas, channels }) =>
      new Promise<DrawnAlphas>(resolve => {
        const canvas = document.querySelector<HTMLCanvasElement>(selector);
        const context = canvas?.getContext('2d');
        const boxes = {
          ...areas,
          anywhere: { x: 0, y: 0, width: innerWidth, height: innerHeight }
        };
        const names = Object.keys(boxes) as (keyof typeof boxes)[];
        const drawn = Object.fromEntries(names.map(name => [name, -1])) as DrawnAlphas;

        if (!canvas || !context) {
          resolve(drawn);

          return;
        }

        const scale = canvas.width / canvas.getBoundingClientRect().width;
        const maxAlpha = (box: Box) => {
          const { data } = context.getImageData(
            Math.round(box.x * scale),
            Math.round(box.y * scale),
            Math.max(1, Math.round(box.width * scale)),
            Math.max(1, Math.round(box.height * scale))
          );
          let max = 0;

          for (let index = channels.alpha; index < data.length; index += channels.count) {
            max = Math.max(max, data[index]);
          }

          return max;
        };
        const start = performance.now();
        const sample = (now: number) => {
          for (const name of names) {
            const box = boxes[name];

            if (box) {
              drawn[name] = Math.max(drawn[name], maxAlpha(box));
            }
          }

          if (now - start < durationMs) {
            requestAnimationFrame(sample);
          } else {
            resolve(drawn);
          }
        };

        requestAnimationFrame(sample);
      }),
    {
      selector,
      durationMs,
      areas,
      channels: { count: RGBA_CHANNEL_COUNT, alpha: ALPHA_CHANNEL }
    }
  );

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
