import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  CALCULATOR_NAME,
  SHARE_CAPTURE_VIEWPORT,
  SHARED_CARD_NAME,
  SHARED_VAT_ADDRESS
} from './constants';
import { getBox, openShareDialog, stubSystemShare, type Box, type Point } from './utils';

// The page compares the app with the captures of the designer, each at its own size (journal J11
// of `docs/design/refonte-neon/ECARTS.md`), with the effects off and a fixed random seed, so that a
// particle drawn by mistake lands at the same place on every run. The captures are drawn with the
// fonts of the design system and without the dust (question Q32): the comparison takes the text
// in, and checks the place of the logo, the keys and the footer.

// Folder of the captures, from the root of the repository, where Playwright runs.
const CAPTURES_FOLDER = 'docs/design/refonte-neon/ecrans';

// Addresses that the test serves itself: a blank page to compare the images on, outside the policy
// of the site, and the captures.
const COMPARISON_URL = '/__visual-test__/comparison.html';
const CAPTURE_URL_PREFIX = '/__visual-test__/captures/';
const COMPARISON_PAGE = '<!DOCTYPE html><title>Comparison</title>';

// A pixel differs when one of its channels differs by more than this, out of 255: most of the edge
// of a glyph, which each system smooths its own way, stays under it; a border, a glow or a glyph
// out of place goes over it.
const CHANNEL_THRESHOLD = 32;

// The share of the compared pixels that may differ. The edges of the glyphs make up to 0.66 % with
// Chromium on macOS, whose text is bolder than on the captures; the same part moved by 1px makes
// from 3.5 % to 6.7 %.
const MAX_DIFFERING_RATIO = 0.015;

// A pixel belongs to the ink of a text when one of its channels is over this, out of 255: half
// way between the dark background and the light text, so that the smoothing of the edges moves the
// ink box by less than a pixel.
const INK_THRESHOLD = 128;

// Pixels kept around the box of the logo, where its ink is searched for.
const LOGO_MARGIN = 4;

// Distance in pixels allowed between a place measured on a capture and the same place in the app:
// the half pixel of a centered box, rounded.
const POSITION_TOLERANCE = 1;

// Channels of a pixel in the data of a canvas: red, green, blue and alpha.
const RGBA_CHANNEL_COUNT = 4;

// Seed of the random numbers that the page draws, `Math.random` being replaced by mulberry32.
const RANDOM_SEED = 109;

/** An edge of a box that the app must place as the capture does. */
type Edge = 'x' | 'y' | 'right' | 'bottom';

/**
 * A capture, the state of the calculator it shows, and the places measured on it with Pillow: the
 * part of the calculator compared pixel by pixel, the center of the logo dot and the vertical
 * center of the GitHub logo. An edge left unchecked differs for a known reason, given in the
 * comment.
 */
interface Capture {
  /** Name of the file of the capture, without its `.png` extension. */
  name: string;
  /** Size of the capture, at which the page opens. */
  viewport: { width: number; height: number };
  /** Address the page opens at, which may carry a shared calculation; `/` by default. */
  address?: string;
  /**
   * Accessible name of a region of the capture that the page loads on demand, such as the card of a
   * shared calculation, which the test waits for; none by default.
   */
  loadedRegion?: string;
  /** Keys typed to reach the state of the capture. */
  typedKeys: string;
  /**
   * The part of the calculator compared pixel by pixel: the whole body, the keypad alone when the
   * screen of the capture holds a feature of a later ticket, or the main landmark, with the card of
   * a shared calculation above the body.
   */
  comparedPart: 'body' | 'keypad' | 'main';
  /** Box of that part on the capture: the body, or the keys from the first to the last one. */
  comparedBox: Box;
  /** Edges of that part that the app must place as the capture does. */
  checkedEdges: readonly Edge[];
  /** Center of the logo dot, on the capture. */
  logoDotCenter: Point;
  /** Vertical center of the GitHub logo of the footer, on the capture. */
  githubLogoCenterY: number;
  /** Share of the compared pixels that may differ, when it has a reason of its own. */
  maxDifferingRatio?: number;
}

const CAPTURES: readonly Capture[] = [
  {
    // The history panel, open by default, sets the body on its left, as on the capture (T4).
    name: 'Main',
    viewport: { width: 1440, height: 900 },
    typedKeys: '',
    comparedPart: 'body',
    comparedBox: { x: 302, y: 132, width: 424, height: 636 },
    checkedEdges: ['x', 'y', 'right', 'bottom'],
    logoDotCenter: { x: 52.5, y: 45.5 },
    githubLogoCenterY: 853.5
  },
  {
    // The screen holds the chip « Ajouter une note » that T4 brings, as on the capture: the whole
    // body, framed by its line, from 172 to 595 and from 194 to 829.
    name: 'Tablet',
    viewport: { width: 768, height: 1024 },
    typedKeys: '1250*12%=',
    comparedPart: 'body',
    comparedBox: { x: 172, y: 194, width: 424, height: 636 },
    checkedEdges: ['x', 'y', 'right', 'bottom'],
    logoDotCenter: { x: 36.5, y: 45.5 },
    githubLogoCenterY: 977.5
  },
  {
    // The screen holds the chip « Ajouter une note », space-1 under the result as on the capture
    // redrawn with Q51: the whole body, from the screen down to the last key, at 792.
    name: 'Mobile',
    viewport: { width: 390, height: 844 },
    typedKeys: '1250*12%=',
    comparedPart: 'body',
    comparedBox: { x: 16, y: 64, width: 358, height: 728 },
    checkedEdges: ['x', 'y', 'right', 'bottom'],
    logoDotCenter: { x: 19.5, y: 35.5 },
    githubLogoCenterY: 813.5
  },
  {
    // The body of landscape holds the toolbar, where the capture shows « Inviter » and « Réglages »,
    // which later tickets bring (T6, T10): the keypad alone. The screen shows no chip (Q51).
    name: 'Landscape',
    viewport: { width: 844, height: 390 },
    typedKeys: '1250*12%=',
    comparedPart: 'keypad',
    comparedBox: { x: 444, y: 11, width: 376, height: 368 },
    checkedEdges: ['x', 'y', 'right', 'bottom'],
    logoDotCenter: { x: 27.5, y: 29.5 },
    githubLogoCenterY: 359.5
  },
  {
    // The card of a calculation received by link, above the body (T5): the main landmark, from
    // the header to the last key, as on Mobile. The screen shows no chip, since no `=` was typed.
    name: 'Shared',
    viewport: { width: 390, height: 844 },
    address: SHARED_VAT_ADDRESS,
    loadedRegion: SHARED_CARD_NAME,
    typedKeys: '',
    comparedPart: 'main',
    comparedBox: { x: 16, y: 64, width: 358, height: 728 },
    checkedEdges: ['x', 'y', 'right', 'bottom'],
    logoDotCenter: { x: 19.5, y: 35.5 },
    githubLogoCenterY: 813.5,
    // The card holds more text than any other compared part, and the capture writes the thousands
    // of its two expressions with a space, where the app writes the narrow space of Q27, which
    // moves the rest of each line: 1.8 % of the pixels differ with Chromium on macOS, 1.3 % without
    // the two lines (journal J108).
    maxDifferingRatio: 0.025
  }
];

// Opens the app at the address and the state of the capture, the mouse away from the keys.
const openAtState = async ({ page, capture }: { page: Page; capture: Capture }) => {
  const { address = '/', loadedRegion, typedKeys } = capture;

  await page.addInitScript(seed => {
    let state = seed;

    // mulberry32, with its own constants: the same numbers, in the same order, at each load.
    Math.random = () => {
      state = (state + 0x6d2b79f5) | 0;

      let mixed = Math.imul(state ^ (state >>> 15), 1 | state);

      mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;

      return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
    };
  }, RANDOM_SEED);
  await page.goto(address);

  const body = page.getByRole('region', { name: CALCULATOR_NAME });

  await expect(body.getByRole('status')).toBeVisible();

  if (loadedRegion) {
    await expect(page.getByRole('region', { name: loadedRegion })).toBeVisible();
  }

  await page.keyboard.type(typedKeys);
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);

  return body;
};

// Returns the box of the keypad, from the top-left corner of its first key to the bottom-right
// corner of its last one: the keys alone, not the chip of the screen.
const getKeypadBox = async (body: Locator): Promise<Box> => {
  const keys = body.locator('.e-keys').getByRole('button');
  const [first, last] = await Promise.all([getBox(keys.first()), getBox(keys.last())]);

  return {
    x: first.x,
    y: first.y,
    width: last.x + last.width - first.x,
    height: last.y + last.height - first.y
  };
};

// Returns the box of the compared part of the calculator in the app.
const getComparedBox = ({ body, part }: { body: Locator; part: Capture['comparedPart'] }) => {
  if (part === 'main') {
    return getBox(body.page().getByRole('main'));
  }

  return part === 'body' ? getBox(body) : getKeypadBox(body);
};

// Rounds a box to whole pixels, as a screenshot clip and the pixels of a capture are.
const roundBox = ({ x, y, width, height }: Box): Box => ({
  x: Math.round(x),
  y: Math.round(y),
  width: Math.round(width),
  height: Math.round(height)
});

// Takes a screenshot of a box of the page, as the base64 of a PNG.
const takeScreenshot = async ({ page, box }: { page: Page; box: Box }) =>
  (await page.screenshot({ clip: box })).toString('base64');

// Opens the blank page, served by the test, where the screenshots and the captures are compared.
const openComparisonPage = async (page: Page) => {
  await page.route(COMPARISON_URL, route =>
    route.fulfill({ contentType: 'text/html', body: COMPARISON_PAGE })
  );
  await page.route(`${CAPTURE_URL_PREFIX}*`, route =>
    route.fulfill({
      path: `${CAPTURES_FOLDER}/${new URL(route.request().url()).pathname.split('/').pop()}`
    })
  );
  await page.goto(COMPARISON_URL);
};

// Counts the pixels that differ between the screenshot of the app and a box of the same size of
// the capture.
const countDifferingPixels = async ({
  page,
  screenshotBase64,
  captureName,
  captureBox
}: {
  page: Page;
  screenshotBase64: string;
  captureName: string;
  captureBox: Box;
}) => {
  await openComparisonPage(page);

  return page.evaluate(
    async ({ screenshotUrl, captureUrl, box, threshold, channelCount }) => {
      const readPixels = async ({ source, x, y }: { source: string; x: number; y: number }) => {
        const image = new Image();

        image.src = source;
        await image.decode();

        const canvas = document.createElement('canvas');

        canvas.width = box.width;
        canvas.height = box.height;

        const context = canvas.getContext('2d') as CanvasRenderingContext2D;

        context.drawImage(image, x, y, box.width, box.height, 0, 0, box.width, box.height);

        return context.getImageData(0, 0, box.width, box.height).data;
      };

      const [ours, theirs] = await Promise.all([
        readPixels({ source: screenshotUrl, x: 0, y: 0 }),
        readPixels({ source: captureUrl, x: box.x, y: box.y })
      ]);
      let differing = 0;

      for (let index = 0; index < ours.length; index += channelCount) {
        const channelDifference = Math.max(
          Math.abs(ours[index] - theirs[index]),
          Math.abs(ours[index + 1] - theirs[index + 1]),
          Math.abs(ours[index + 2] - theirs[index + 2])
        );

        differing += channelDifference > threshold ? 1 : 0;
      }

      return { compared: ours.length / channelCount, differing };
    },
    {
      screenshotUrl: `data:image/png;base64,${screenshotBase64}`,
      captureUrl: `${CAPTURE_URL_PREFIX}${captureName}.png`,
      box: captureBox,
      threshold: CHANNEL_THRESHOLD,
      channelCount: RGBA_CHANNEL_COUNT
    }
  );
};

// Measures the box of the ink of a text in the screenshot of the app and in the same box of the
// capture, both relative to that box. Like countDifferingPixels, it reads the images in a function
// that page.evaluate runs alone in the page, out of reach of the helpers of this file.
const measureInkBoxes = async ({
  page,
  screenshotBase64,
  captureName,
  box
}: {
  page: Page;
  screenshotBase64: string;
  captureName: string;
  box: Box;
}) => {
  await openComparisonPage(page);

  return page.evaluate(
    async ({ screenshotUrl, captureUrl, box, threshold, channelCount }) => {
      const measure = async ({ source, x, y }: { source: string; x: number; y: number }) => {
        const image = new Image();

        image.src = source;
        await image.decode();

        const canvas = document.createElement('canvas');

        canvas.width = box.width;
        canvas.height = box.height;

        const context = canvas.getContext('2d') as CanvasRenderingContext2D;

        context.drawImage(image, x, y, box.width, box.height, 0, 0, box.width, box.height);

        const pixels = context.getImageData(0, 0, box.width, box.height).data;
        let left = box.width;
        let top = box.height;
        let right = 0;
        let bottom = 0;

        for (let index = 0; index < pixels.length; index += channelCount) {
          const isInk = Math.max(pixels[index], pixels[index + 1], pixels[index + 2]) > threshold;

          if (isInk) {
            const pixel = index / channelCount;
            const column = pixel % box.width;
            const row = Math.floor(pixel / box.width);

            left = Math.min(left, column);
            top = Math.min(top, row);
            right = Math.max(right, column + 1);
            bottom = Math.max(bottom, row + 1);
          }
        }

        return { x: left, y: top, width: right - left, height: bottom - top };
      };

      const [ours, theirs] = await Promise.all([
        measure({ source: screenshotUrl, x: 0, y: 0 }),
        measure({ source: captureUrl, x: box.x, y: box.y })
      ]);

      return { ours, theirs };
    },
    {
      screenshotUrl: `data:image/png;base64,${screenshotBase64}`,
      captureUrl: `${CAPTURE_URL_PREFIX}${captureName}.png`,
      box,
      threshold: INK_THRESHOLD,
      channelCount: RGBA_CHANNEL_COUNT
    }
  );
};

// Gives the four edges of a box, by name.
const getEdges = ({ x, y, width, height }: Box): Record<Edge, number> => ({
  x,
  y,
  right: x + width,
  bottom: y + height
});

test.use({ reducedMotion: 'reduce' });

for (const capture of CAPTURES) {
  test.describe(`against the ${capture.name} capture, at ${capture.viewport.width}x${capture.viewport.height}`, () => {
    test.use({ viewport: capture.viewport });

    test(`draws the ${capture.comparedPart} at the size of the capture, at its place`, async ({
      page
    }) => {
      const body = await openAtState({ page, capture });
      const actual = await getComparedBox({ body, part: capture.comparedPart });
      const actualEdges = getEdges(actual);
      const expectedEdges = getEdges(capture.comparedBox);

      expect(actual.width, `the ${capture.comparedPart} width`).toBeCloseTo(
        capture.comparedBox.width,
        0
      );
      expect(actual.height, `the ${capture.comparedPart} height`).toBeCloseTo(
        capture.comparedBox.height,
        0
      );

      for (const edge of capture.checkedEdges) {
        expect(
          Math.abs(actualEdges[edge] - expectedEdges[edge]),
          `the ${edge} of the ${capture.comparedPart}`
        ).toBeLessThanOrEqual(POSITION_TOLERANCE);
      }
    });

    test('places the logo dot and the GitHub logo as the capture does', async ({ page }) => {
      await openAtState({ page, capture });

      const dot = await getBox(page.locator('.header__dot'));
      const githubLogo = await getBox(page.getByRole('contentinfo').locator('svg'));

      expect(
        Math.abs(dot.x + dot.width / 2 - capture.logoDotCenter.x),
        'the dot x'
      ).toBeLessThanOrEqual(POSITION_TOLERANCE);
      expect(
        Math.abs(dot.y + dot.height / 2 - capture.logoDotCenter.y),
        'the dot y'
      ).toBeLessThanOrEqual(POSITION_TOLERANCE);
      expect(
        Math.abs(githubLogo.y + githubLogo.height / 2 - capture.githubLogoCenterY),
        'the GitHub logo y'
      ).toBeLessThanOrEqual(POSITION_TOLERANCE);
    });

    test('writes the logo as the capture does, in its font, size and spacing', async ({ page }) => {
      await openAtState({ page, capture });

      const logo = await getBox(page.getByRole('heading', { level: 1 }));
      const box = roundBox({
        x: logo.x - LOGO_MARGIN,
        y: logo.y - LOGO_MARGIN,
        width: logo.width + 2 * LOGO_MARGIN,
        height: logo.height + 2 * LOGO_MARGIN
      });
      const screenshotBase64 = await takeScreenshot({ page, box });
      const { ours, theirs } = await measureInkBoxes({
        page,
        screenshotBase64,
        captureName: capture.name,
        box
      });
      const ourEdges = getEdges(ours);
      const theirEdges = getEdges(theirs);

      for (const edge of Object.keys(ourEdges) as Edge[]) {
        expect(
          Math.abs(ourEdges[edge] - theirEdges[edge]),
          `the ${edge} of the ink of the logo`
        ).toBeLessThanOrEqual(POSITION_TOLERANCE);
      }
    });

    test(`draws the ${capture.comparedPart} as the capture does, its text included`, async ({
      page
    }) => {
      const body = await openAtState({ page, capture });
      const actual = roundBox(await getComparedBox({ body, part: capture.comparedPart }));
      const screenshotBase64 = await takeScreenshot({
        page,
        box: { ...actual, width: capture.comparedBox.width, height: capture.comparedBox.height }
      });
      const { compared, differing } = await countDifferingPixels({
        page,
        screenshotBase64,
        captureName: capture.name,
        captureBox: capture.comparedBox
      });

      expect(differing / compared, `${differing} of ${compared} pixels differ`).toBeLessThanOrEqual(
        capture.maxDifferingRatio ?? MAX_DIFFERING_RATIO
      );
    });
  });
}

/**
 * The Share capture: the dialog alone, 560 × 532, in the middle of a window of 720 × 640, opened
 * on the calculation of the Share mockup, with « Partager… » as a phone shows it.
 */
const SHARE_CAPTURE = {
  name: 'Share',
  viewport: SHARE_CAPTURE_VIEWPORT,
  dialogBox: { x: 80, y: 54, width: 560, height: 532 },
  // The card and the field of the link write the address of the site, `localhost` in the test and
  // `calculator.issoufi.fr` on the capture, and the capture writes the thousands of the expression
  // with a space, where the app writes the narrow space of Q27. The dialog holds more text than
  // any other compared part, whose edges Linux smooths its own way: against the capture redrawn
  // with the answer to Q61, 2.2 % of the pixels differ with Chromium on macOS and 2.9 % on Linux;
  // against the first one, 2.2 % and 2.8 %, and 1.3 % and 1.9 % without the three parts (journal
  // J118). The CI and a Linux container of Playwright count the same pixels. The Linux count, 8,652
  // of 297,920, lies 285 pixels under the limit: a new Chromium may pass it, so measure again first.
  maxDifferingRatio: 0.03
} as const;

test.describe(`against the Share capture, at ${SHARE_CAPTURE.viewport.width}x${SHARE_CAPTURE.viewport.height}`, () => {
  test.use({ viewport: SHARE_CAPTURE.viewport });

  // Opens the dialog as on the capture, the mouse away from its buttons.
  const openAsCaptured = async (page: Page) => {
    await stubSystemShare(page);
    const { dialog } = await openShareDialog(page);

    await page.mouse.move(0, 0);
    await page.evaluate(() => document.fonts.ready);

    return dialog;
  };

  test('draws the dialog at the size of the capture, at its place', async ({ page }) => {
    const actualEdges = getEdges(await getBox(await openAsCaptured(page)));
    const expectedEdges = getEdges(SHARE_CAPTURE.dialogBox);

    for (const edge of Object.keys(expectedEdges) as Edge[]) {
      expect(
        Math.abs(actualEdges[edge] - expectedEdges[edge]),
        `the ${edge} of the dialog`
      ).toBeLessThanOrEqual(POSITION_TOLERANCE);
    }
  });

  test('draws the dialog as the capture does, its card and its text included', async ({ page }) => {
    const actual = roundBox(await getBox(await openAsCaptured(page)));
    const screenshotBase64 = await takeScreenshot({
      page,
      box: {
        ...actual,
        width: SHARE_CAPTURE.dialogBox.width,
        height: SHARE_CAPTURE.dialogBox.height
      }
    });
    const { compared, differing } = await countDifferingPixels({
      page,
      screenshotBase64,
      captureName: SHARE_CAPTURE.name,
      captureBox: SHARE_CAPTURE.dialogBox
    });

    expect(differing / compared, `${differing} of ${compared} pixels differ`).toBeLessThanOrEqual(
      SHARE_CAPTURE.maxDifferingRatio
    );
  });
});
