import { expect, test, type Page } from '@playwright/test';
import { LAPTOP_VIEWPORT } from './constants';

// The particles of the design system in the production build (« Particules et mouvement »): two
// canvases over the page, which draw nothing when the system asks for less motion, and never draw
// over the result while `=` clears its line.

// Selectors of the canvas of the dust, under the calculator, and of the one of the bursts above it.
const AMBIENT_CANVAS = '.e-particles--ambient';
const FX_CANVAS = '.e-particles--fx';

// Selectors of the screen and of its result, which bound the area that the bursts leave clear.
const SCREEN = '.e-screen';
const RESULT = '.e-screen__result';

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

/** What the canvas of the bursts drew, frame after frame, over the result and anywhere. */
interface DrawnAlphas {
  /** Highest alpha drawn over the area of the result, out of 255. */
  overResult: number;
  /** Highest alpha drawn anywhere on the canvas, out of 255. */
  anywhere: number;
}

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

/**
 * Watches a canvas frame after frame for a time, and gives the highest alpha it drew over a box
 * and anywhere. The area of the result spans the width of the screen, from the top of the result
 * to the bottom of the screen.
 */
const watchCanvas = ({
  page,
  selector,
  durationMs
}: {
  page: Page;
  selector: string;
  durationMs: number;
}) =>
  page.evaluate(
    ({ selector, durationMs, selectors, channels }) =>
      new Promise<DrawnAlphas>(resolve => {
        const canvas = document.querySelector<HTMLCanvasElement>(selector);
        const context = canvas?.getContext('2d');
        const screen = document.querySelector(selectors.screen)?.getBoundingClientRect();
        const resultTop = document.querySelector(selectors.result)?.getBoundingClientRect().y;

        if (!canvas || !context || !screen || resultTop === undefined) {
          resolve({ overResult: -1, anywhere: -1 });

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
        const resultArea = {
          x: screen.x,
          y: resultTop,
          width: screen.width,
          height: screen.y + screen.height - resultTop
        };
        const drawn = { overResult: 0, anywhere: 0 };
        const start = performance.now();
        const sample = (now: number) => {
          drawn.overResult = Math.max(drawn.overResult, maxAlpha(resultArea));
          drawn.anywhere = Math.max(
            drawn.anywhere,
            maxAlpha({ x: 0, y: 0, width: innerWidth, height: innerHeight })
          );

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
      selectors: { screen: SCREEN, result: RESULT },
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

    const sweep = await watchCanvas({ page, selector: FX_CANVAS, durationMs: SWEEP_WATCH_MS });

    expect(sweep.anywhere, 'the line and its particles').toBeGreaterThan(0);
    expect(sweep.overResult, 'the area of the result').toBe(0);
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
