import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  ACCOUNT_PATH,
  AUTH_PATHS,
  AVATAR_NAME,
  BP_COMPACT,
  BP_SHORT,
  CALCULATOR_NAME,
  EMPTY_SESSION_CALCULATOR,
  HISTORY_API_PATH,
  IMPORT_DEVICE_ENTRIES,
  IMPORT_DIALOG_NAME,
  LOGO_MARK,
  LOGO_MARK_COMPACT,
  MOCKUP_SESSION,
  NOT_FOUND_PATH,
  PRIVACY_PATH,
  SERVICE_UNAVAILABLE_PATH,
  SESSION_ADDRESS,
  SESSION_HOST,
  SESSION_GUEST,
  SHARE_CAPTURE_VIEWPORT,
  SHARED_CARD_NAME,
  SHARED_VAT_ADDRESS,
  SIGN_IN_NAME
} from './constants';
import {
  answerAsHostedSession,
  answerAsRunningSession,
  buildSessionCalculator,
  buildSessionResult,
  createSessionAsAdam,
  getBox,
  openSettingsPanel,
  openShareDialog,
  routeSession,
  seedHistoryEntries,
  signInAsMockupUser,
  stubSystemShare,
  type Box,
  type Point
} from './utils';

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
 * part of the calculator compared pixel by pixel, the center of the sign of the logo and the
 * vertical center of the GitHub logo. An edge left unchecked differs for a known reason, given in the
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
  /** Center of the sign of the logo, on the capture. */
  logoMarkCenter: Point;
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
    logoMarkCenter: { x: 62, y: 46 },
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
    logoMarkCenter: { x: 46, y: 46 },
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
    logoMarkCenter: { x: 28, y: 36 },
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
    logoMarkCenter: { x: 36, y: 30 },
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
    logoMarkCenter: { x: 28, y: 36 },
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

/**
 * The side of the sign of the logo in a window of this size: `logo-mark`, and `logo-mark-compact`
 * from `bp-compact` of width or `bp-short` of height down, on a phone and in landscape.
 */
const getLogoMarkSize = ({ width, height }: { width: number; height: number }) => {
  const isCompact = width <= BP_COMPACT || height <= BP_SHORT;

  return isCompact ? LOGO_MARK_COMPACT : LOGO_MARK;
};

// Checks that the sign of the logo of the header takes its size and its place on the capture.
const checkLogoMark = async ({
  page,
  center,
  viewport
}: {
  page: Page;
  center: Point;
  viewport: { width: number; height: number };
}) => {
  const sign = await getBox(page.locator('.e-logo-mark'));
  const size = getLogoMarkSize(viewport);

  expect(sign.width, 'the sign width').toBeCloseTo(size, 0);
  expect(sign.height, 'the sign height').toBeCloseTo(size, 0);
  expect(Math.abs(sign.x + sign.width / 2 - center.x), 'the sign x').toBeLessThanOrEqual(
    POSITION_TOLERANCE
  );
  expect(Math.abs(sign.y + sign.height / 2 - center.y), 'the sign y').toBeLessThanOrEqual(
    POSITION_TOLERANCE
  );
};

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
// the capture, but those of the masked box, relative to both, such as the label of a button.
const countDifferingPixels = async ({
  page,
  screenshotBase64,
  captureName,
  captureBox,
  maskedBox
}: {
  page: Page;
  screenshotBase64: string;
  captureName: string;
  captureBox: Box;
  maskedBox?: Box;
}) => {
  await openComparisonPage(page);

  return page.evaluate(
    async ({ screenshotUrl, captureUrl, box, mask, threshold, channelCount }) => {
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
      const isMasked = (pixel: number) => {
        const column = pixel % box.width;
        const row = Math.floor(pixel / box.width);

        return (
          mask !== null &&
          column >= mask.x &&
          column < mask.x + mask.width &&
          row >= mask.y &&
          row < mask.y + mask.height
        );
      };

      const [ours, theirs] = await Promise.all([
        readPixels({ source: screenshotUrl, x: 0, y: 0 }),
        readPixels({ source: captureUrl, x: box.x, y: box.y })
      ]);
      let compared = 0;
      let differing = 0;

      for (let index = 0; index < ours.length; index += channelCount) {
        if (isMasked(index / channelCount)) {
          continue;
        }

        const channelDifference = Math.max(
          Math.abs(ours[index] - theirs[index]),
          Math.abs(ours[index + 1] - theirs[index + 1]),
          Math.abs(ours[index + 2] - theirs[index + 2])
        );

        compared += 1;
        differing += channelDifference > threshold ? 1 : 0;
      }

      return { compared, differing };
    },
    {
      screenshotUrl: `data:image/png;base64,${screenshotBase64}`,
      captureUrl: `${CAPTURE_URL_PREFIX}${captureName}.png`,
      box: captureBox,
      mask: maskedBox ?? null,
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

    test('places the logo sign and the GitHub logo as the capture does', async ({ page }) => {
      await openAtState({ page, capture });
      await checkLogoMark({ page, center: capture.logoMarkCenter, viewport: capture.viewport });

      const githubLogo = await getBox(page.getByRole('contentinfo').locator('svg'));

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
  maxDifferingRatio: 0.03,
  // The sign of the logo of the card, logo-mark-sm centered on (137, 167), with 2px around it.
  cardLogoMarkBox: { x: 126, y: 156, width: 22, height: 22 }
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

  test('draws the sign of the logo of the card, without sparks, as the capture does', async ({
    page
  }) => {
    const dialog = roundBox(await getBox(await openAsCaptured(page)));
    const { cardLogoMarkBox, dialogBox } = SHARE_CAPTURE;
    const screenshotBase64 = await takeScreenshot({
      page,
      box: {
        ...cardLogoMarkBox,
        x: dialog.x + cardLogoMarkBox.x - dialogBox.x,
        y: dialog.y + cardLogoMarkBox.y - dialogBox.y
      }
    });
    const { compared, differing } = await countDifferingPixels({
      page,
      screenshotBase64,
      captureName: SHARE_CAPTURE.name,
      captureBox: cardLogoMarkBox
    });

    expect(differing / compared, `${differing} of ${compared} pixels differ`).toBeLessThanOrEqual(
      MAX_DIFFERING_RATIO
    );
  });
});

/** How a part of the Settings panel is compared with the capture. */
type SettingsComparison = 'pixels' | 'ink';

/** A part of the Settings panel, compared on its own with the same part of the capture. */
interface SettingsPart {
  /** Name of the part in the messages. */
  name: string;
  /** Selector of the part in the panel. */
  selector: string;
  /** Box of the part on the capture. */
  captureBox: Box;
  /**
   * How the part is compared: pixel by pixel, or by the box of its ink for a text alone, whose
   * glyphs Linux spaces its own way. @default 'pixels'
   */
  comparison?: SettingsComparison;
  /** Share of its pixels that may differ, when it has a reason of its own. */
  maxDifferingRatio?: number;
}

/** Top of the first row of the shortcuts on the Settings capture, and the pitch of the rows. */
const CAPTURE_FIRST_ROW_TOP = 292;
const CAPTURE_ROW_PITCH = 34;

/** Number of rows of the shortcuts on the Settings capture. */
const SHORTCUT_ROW_COUNT = 9;

/** Place of the row « Copier le résultat » among the rows of the shortcuts. */
const COPY_ROW_INDEX = 7;

/** Distance from the left of the panel to its parts: its padding, space-6. */
const SETTINGS_PANEL_PADDING = 24;

/**
 * Distance in pixels allowed between the width of the ink of a text and the same width on the
 * capture: the heading of the shortcuts, in capitals spaced by `ls-caption`, is 1px wider than on
 * the capture on macOS and 3px wider on Linux.
 */
const INK_WIDTH_TOLERANCE = 3;

/**
 * The Settings capture: the panel alone, 432px wide, 24px inside a frame of 480 × 680, before
 * any choice with the effects on, Plein pressed. Its parts are compared one by one, each from its
 * own top: the app rounds the gaps of the mockup to the spacing tokens and lets the panel end with
 * its content (journal J127), which moves the parts under the first ones by a few pixels.
 *
 * The parts hold more edges of glyphs and of keys than the body, and less background: up to 2.3 %
 * of their pixels differ on macOS (the title « Effets ») and 4.4 % on Linux (the row « Ouvrir
 * l’historique »). The description and the heading of the shortcuts, texts alone, differ by 4.8 %
 * and 1.3 % on macOS but by 15.4 % and 14 % on Linux, whose glyphs stand up to 3px from those of
 * macOS at the end of a line: the box of their ink is compared instead, to the pixel (journal
 * J127).
 */
const SETTINGS_CAPTURE = {
  name: 'Settings',
  viewport: { width: 1440, height: 900 },
  panelWidth: 432,
  maxDifferingRatio: 0.05,
  parts: [
    {
      name: 'header',
      selector: '.settings__header',
      captureBox: { x: 48, y: 48, width: 384, height: 44 }
    },
    {
      name: 'title « Effets »',
      selector: '.effects-control__title',
      captureBox: { x: 48, y: 112, width: 384, height: 19 }
    },
    {
      name: 'description',
      selector: '.effects-control__description',
      captureBox: { x: 48, y: 131, width: 384, height: 36 },
      comparison: 'ink'
    },
    {
      name: 'segmented control',
      selector: '.e-seg',
      captureBox: { x: 48, y: 177, width: 384, height: 52 }
    },
    {
      name: 'heading of the shortcuts',
      selector: '#raccourcis',
      captureBox: { x: 48, y: 270, width: 384, height: 14 },
      comparison: 'ink'
    },
    ...Array.from({ length: SHORTCUT_ROW_COUNT }, (_, index) => ({
      name: `row ${index + 1} of the shortcuts`,
      selector: `.shortcut-list__row >> nth=${index}`,
      captureBox: {
        x: 48,
        y: CAPTURE_FIRST_ROW_TOP + index * CAPTURE_ROW_PITCH,
        width: 384,
        height: 32
      },
      // The mockup writes Ctrl, + and C with spaces in this row alone, where the other rows and
      // the app put space-1 between keys: Ctrl and + stand 1px to the left of the capture, and
      // 5.8 % of the pixels differ on macOS, 5.6 % on Linux (journal J127).
      maxDifferingRatio: index === COPY_ROW_INDEX ? 0.065 : undefined
    }))
  ] satisfies SettingsPart[]
} as const;

test.describe(`against the Settings capture, at ${SETTINGS_CAPTURE.viewport.width}x${SETTINGS_CAPTURE.viewport.height}`, () => {
  test.use({ viewport: SETTINGS_CAPTURE.viewport, reducedMotion: 'no-preference' });

  // Opens the panel as on the capture, with the copy of a platform other than a Mac, the mouse
  // away from its buttons and the focus off « Fermer ».
  const openAsCaptured = async (page: Page) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'platform', { get: () => 'Win32' });
    });
    await page.goto('/');
    await expect(page.getByRole('status').first()).toBeVisible();
    const { dialog } = await openSettingsPanel(page);

    await page.mouse.move(0, 0);
    await dialog.getByRole('button', { name: 'Fermer' }).blur();
    await page.evaluate(() => document.fonts.ready);

    return dialog;
  };

  test('draws the panel 432px wide, each part inside its padding, as wide as on the capture', async ({
    page
  }) => {
    const dialog = await openAsCaptured(page);
    const panel = await getBox(dialog);

    expect(panel.width, 'the width of the panel').toBeCloseTo(SETTINGS_CAPTURE.panelWidth, 0);

    for (const part of SETTINGS_CAPTURE.parts) {
      const box = await getBox(dialog.locator(part.selector));

      expect
        .soft(box.x - panel.x, `the left of the ${part.name}`)
        .toBeCloseTo(SETTINGS_PANEL_PADDING, 0);
      expect.soft(box.width, `the width of the ${part.name}`).toBeCloseTo(part.captureBox.width, 0);
    }
  });

  test('draws each part as the capture does, its text included', async ({ page }) => {
    const dialog = await openAsCaptured(page);
    const screenshots: { part: SettingsPart; screenshotBase64: string }[] = [];

    // Every screenshot first: the comparison page replaces the app.
    for (const part of SETTINGS_CAPTURE.parts) {
      const actual = roundBox(await getBox(dialog.locator(part.selector)));

      screenshots.push({
        part,
        screenshotBase64: await takeScreenshot({
          page,
          box: { ...actual, width: part.captureBox.width, height: part.captureBox.height }
        })
      });
    }

    for (const { part, screenshotBase64 } of screenshots) {
      const images = {
        page,
        screenshotBase64,
        captureName: SETTINGS_CAPTURE.name
      };

      if (part.comparison === 'ink') {
        const { ours, theirs } = await measureInkBoxes({ ...images, box: part.captureBox });
        const ink = `the ink of the ${part.name}`;

        expect
          .soft(Math.abs(ours.x - theirs.x), `the left of ${ink}`)
          .toBeLessThanOrEqual(POSITION_TOLERANCE);
        expect
          .soft(Math.abs(ours.y - theirs.y), `the top of ${ink}`)
          .toBeLessThanOrEqual(POSITION_TOLERANCE);
        expect
          .soft(Math.abs(ours.width - theirs.width), `the width of ${ink}`)
          .toBeLessThanOrEqual(INK_WIDTH_TOLERANCE);
        expect
          .soft(Math.abs(ours.height - theirs.height), `the height of ${ink}`)
          .toBeLessThanOrEqual(POSITION_TOLERANCE);
        continue;
      }

      const { compared, differing } = await countDifferingPixels({
        ...images,
        captureBox: part.captureBox
      });

      expect
        .soft(differing / compared, `${differing} of ${compared} pixels of the ${part.name} differ`)
        .toBeLessThanOrEqual(part.maxDifferingRatio ?? SETTINGS_CAPTURE.maxDifferingRatio);
    }
  });
});

/** A part of Inviter, compared on its own with the same part of the Invite capture. */
interface InvitePart {
  /** Name of the part in the messages. */
  name: string;
  /** Selector of the part in the dialog, or `null` for the top of the dialog, from its edge. */
  selector: string | null;
  /** Box of the part on the capture. */
  captureBox: Box;
  /**
   * How the part is compared: pixel by pixel, or by the box of its ink for a text alone, whose
   * glyphs differ the most from one rendering to another. @default 'pixels'
   */
  comparison?: SettingsComparison;
  /** Share of its pixels that may differ, when it has a reason of its own. */
  maxDifferingRatio?: number;
}

/** Height of the top of Inviter, from its edge to the rule above the participants, included. */
const INVITE_TOP_HEIGHT = 350;

/**
 * The Invite capture: the dialog alone, 560 × 740, in the middle of a window of 720 × 840, Adam
 * hosting the session that Sarah joined, the guests allowed to calculate, with « Envoyer
 * l'invitation… » as a phone shows it.
 *
 * The mockup puts 6px under the caption of the participants and 10px between its two buttons,
 * which `space-2` and `space-3` round (journal J24, as J36 rounds the 10px of the header): the
 * dialog is {@link INVITE_ROUNDING} taller, so its parts are compared one by one, each from its own
 * top. The field of the link writes the address of the site, `localhost` in the test and
 * `calculator.issoufi.fr` on the capture, and is left out.
 *
 * The parts hold the text of the dialog, whose glyphs Linux smooths and spaces its own way: on
 * macOS up to 2.4 % of their pixels differ (the rows of the participants), on Linux up to 4.6 %
 * (the top, 8,412 of 181,080), in the Playwright image of Linux, which counts as the CI does. The
 * caption in capitals and the footnote, texts alone, differ by 2.1 % and 3.3 % on macOS but by
 * 7.7 % and more on Linux, at the same size, weight and color: the box of their ink is compared
 * instead, as for the texts of the Settings capture.
 */
const INVITE_CAPTURE = {
  name: 'Invite',
  viewport: { width: 720, height: 840 },
  dialogBox: { x: 80, y: 50, width: 560, height: 740 },
  maxDifferingRatio: 0.05,
  parts: [
    {
      name: 'top, to the rule',
      selector: null,
      captureBox: { x: 80, y: 50, width: 560, height: INVITE_TOP_HEIGHT }
    },
    {
      name: 'caption of the participants',
      selector: '.participant-list__caption',
      captureBox: { x: 104, y: 416, width: 512, height: 14 },
      comparison: 'ink'
    },
    {
      name: 'rows of Adam and Sarah',
      selector: '.participant-list__rows',
      captureBox: { x: 104, y: 440, width: 512, height: 100 }
    },
    {
      name: 'free seats',
      selector: '.participant-list__free',
      captureBox: { x: 104, y: 544, width: 512, height: 48 }
    },
    {
      name: "button « Envoyer l'invitation… »",
      selector: '.e-btn--primary',
      captureBox: { x: 104, y: 612, width: 512, height: 48 }
    },
    {
      name: 'button « Terminer la session pour tout le monde »',
      selector: '.e-btn--danger',
      captureBox: { x: 104, y: 670, width: 512, height: 48 },
      // Its red label on the dark red of the button: 1.1 % of the pixels differ on macOS, 5.9 %
      // on Linux (1,457 of 24,576).
      maxDifferingRatio: 0.065
    },
    {
      name: 'footnote',
      selector: '.invite__footnote',
      captureBox: { x: 104, y: 734, width: 512, height: 32 },
      comparison: 'ink'
    }
  ] satisfies InvitePart[]
} as const;

/** How much taller Inviter is than the capture: 2px under the caption, 2px between the buttons. */
const INVITE_ROUNDING = 4;

test.describe(`against the Invite capture, at ${INVITE_CAPTURE.viewport.width}x${INVITE_CAPTURE.viewport.height}`, () => {
  test.use({ viewport: INVITE_CAPTURE.viewport });

  // Opens Inviter as on the capture, the mouse away from its buttons and the focus off the field.
  const openAsCaptured = async (page: Page) => {
    await stubSystemShare(page);
    await routeSession({ page, answer: answerAsHostedSession });
    await page.goto('/');

    const dialog = await createSessionAsAdam(page);

    await expect(dialog.getByText('Participants · 2 sur 4')).toBeVisible();
    await page.mouse.move(0, 0);
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await page.evaluate(() => document.fonts.ready);

    return dialog;
  };

  test('draws the dialog as wide as the capture, in the middle of the window, taller by the rounding', async ({
    page
  }) => {
    const actual = await getBox(await openAsCaptured(page));
    const expected = INVITE_CAPTURE.dialogBox;
    const middle = ({ y, height }: Box) => y + height / 2;

    expect(Math.abs(actual.x - expected.x), 'the left of the dialog').toBeLessThanOrEqual(
      POSITION_TOLERANCE
    );
    expect(Math.abs(actual.width - expected.width), 'the width of the dialog').toBeLessThanOrEqual(
      POSITION_TOLERANCE
    );
    expect(
      Math.abs(actual.height - (expected.height + INVITE_ROUNDING)),
      'the height of the dialog'
    ).toBeLessThanOrEqual(POSITION_TOLERANCE);
    expect(
      Math.abs(middle(actual) - middle(expected)),
      'the middle of the dialog'
    ).toBeLessThanOrEqual(POSITION_TOLERANCE);
  });

  test('draws each part as the capture does, its text included', async ({ page }) => {
    const dialog = await openAsCaptured(page);
    const dialogBox = roundBox(await getBox(dialog));
    const link = roundBox(await getBox(dialog.getByRole('textbox', { name: "Lien d'invitation" })));
    const screenshots: { part: InvitePart; screenshotBase64: string; maskedBox?: Box }[] = [];

    // Every screenshot first: the comparison page replaces the app.
    for (const part of INVITE_CAPTURE.parts) {
      const actual =
        part.selector === null ? dialogBox : roundBox(await getBox(dialog.locator(part.selector)));

      screenshots.push({
        part,
        screenshotBase64: await takeScreenshot({
          page,
          box: { ...actual, width: part.captureBox.width, height: part.captureBox.height }
        }),
        maskedBox:
          part.selector === null
            ? { ...link, x: link.x - dialogBox.x, y: link.y - dialogBox.y }
            : undefined
      });
    }

    for (const { part, screenshotBase64, maskedBox } of screenshots) {
      const images = { page, screenshotBase64, captureName: INVITE_CAPTURE.name };

      if (part.comparison === 'ink') {
        const { ours, theirs } = await measureInkBoxes({ ...images, box: part.captureBox });
        const ink = `the ink of the ${part.name}`;

        expect
          .soft(Math.abs(ours.x - theirs.x), `the left of ${ink}`)
          .toBeLessThanOrEqual(POSITION_TOLERANCE);
        expect
          .soft(Math.abs(ours.y - theirs.y), `the top of ${ink}`)
          .toBeLessThanOrEqual(POSITION_TOLERANCE);
        expect
          .soft(Math.abs(ours.width - theirs.width), `the width of ${ink}`)
          .toBeLessThanOrEqual(INK_WIDTH_TOLERANCE);
        expect
          .soft(Math.abs(ours.height - theirs.height), `the height of ${ink}`)
          .toBeLessThanOrEqual(POSITION_TOLERANCE);
        continue;
      }

      const { compared, differing } = await countDifferingPixels({
        ...images,
        captureBox: part.captureBox,
        maskedBox
      });

      expect
        .soft(differing / compared, `${differing} of ${compared} pixels of the ${part.name} differ`)
        .toBeLessThanOrEqual(part.maxDifferingRatio ?? INVITE_CAPTURE.maxDifferingRatio);
    }
  });
});

/** How a part of a page is compared with its capture: its place alone, or its look too. */
type PartComparison = SettingsComparison | 'place';

/** A part of a page, such as an error page, compared on its own with the same part of its capture. */
interface CapturePart {
  /** Name of the part in the messages. */
  name: string;
  /** Selector of the part in the page. */
  selector: string;
  /** Box of the part on the capture. */
  captureBox: Box;
  /**
   * How the part is compared: pixel by pixel, by the box of its ink for a text, whose glyphs Linux
   * spaces its own way, or by its place alone for a part that a deviation redraws.
   * @default 'pixels'
   */
  comparison?: PartComparison;
  /** Edges of the part that the page must place as the capture does. */
  checkedEdges: readonly Edge[];
  /**
   * Distance in pixels allowed between an edge of the part and the same edge on the capture, when
   * a deviation moves the part. @default POSITION_TOLERANCE
   */
  positionTolerance?: number;
  /**
   * Distance in pixels that the page moves the part down from its place on the capture, when a text
   * above it is longer than on the capture. @default 0
   */
  movedDownBy?: number;
  /** Share of its pixels that may differ, when it has a reason of its own. */
  maxDifferingRatio?: number;
  /**
   * Whether the pixels of its label, and {@link LABEL_MASK_MARGIN} around it, are left out of the
   * comparison, for a button or a pill whose frame matters more than the glyphs. @default false
   */
  masksLabel?: boolean;
  /**
   * Distance in pixels allowed between the width of its ink and the same width on the capture,
   * for a long line of text. @default INK_WIDTH_TOLERANCE
   */
  inkWidthTolerance?: number;
  /**
   * Distance in pixels allowed between the height of its ink and the same height on the capture,
   * for a muted text whose glyphs the capture draws thinner. @default POSITION_TOLERANCE
   */
  inkHeightTolerance?: number;
  /**
   * Whether its text is centered, so that its ink is placed by its center: Linux writes a line
   * wider than macOS, which moves the left of a centered line by half of that width.
   * @default false
   */
  isCentered?: boolean;
}

/**
 * Pixels kept around the label of a button or a pill when it is left out of the comparison: its
 * glyphs stand up to a pixel apart on the capture.
 */
const LABEL_MASK_MARGIN = 2;

/**
 * Distance in pixels allowed between the width of the ink of a line of about 400px and the same
 * width on the capture: Linux spaces the glyphs of the sentence of Error404 5px wider than macOS
 * does, and those of its title 4px.
 */
const LONG_LINE_INK_WIDTH_TOLERANCE = 6;

/**
 * Gives the box of the text of an element, relative to the element, such as the label of a button.
 *
 * @param locator - The element, whose own text is its label.
 * @returns The box of its text.
 */
const getLabelBox = (locator: Locator): Promise<Box> =>
  locator.evaluate(element => {
    const range = document.createRange();

    range.selectNodeContents(element);

    const label = range.getBoundingClientRect();
    const part = element.getBoundingClientRect();

    return { x: label.x - part.x, y: label.y - part.y, width: label.width, height: label.height };
  });

/** Parameters of {@link growBox}. */
interface GrowBoxParams {
  /** The box to grow. */
  box: Box;
  /** Pixels added on every side. */
  margin: number;
}

/**
 * Grows a box by a margin on every side, to whole pixels.
 *
 * @param params - The box and the margin, in pixels.
 * @returns The box grown, its edges rounded outward.
 */
const growBox = ({ box, margin }: GrowBoxParams): Box => {
  const x = Math.floor(box.x - margin);
  const y = Math.floor(box.y - margin);

  return {
    x,
    y,
    width: Math.ceil(box.x + box.width + margin) - x,
    height: Math.ceil(box.y + box.height + margin) - y
  };
};

/** Parameters of {@link checkPartPlaces}. */
interface CheckPartPlacesParams {
  /** The page, open as on the capture. */
  page: Page;
  /** The parts whose edges are checked. */
  parts: readonly CapturePart[];
}

/**
 * Checks that each part stands where the capture draws it, on the edges the part names, each with
 * a soft assertion, so that one run lists every part out of place.
 */
const checkPartPlaces = async ({ page, parts }: CheckPartPlacesParams) => {
  for (const part of parts) {
    const actualEdges = getEdges(await getBox(page.locator(part.selector)));
    const expectedEdges = getEdges({
      ...part.captureBox,
      y: part.captureBox.y + (part.movedDownBy ?? 0)
    });

    for (const edge of part.checkedEdges) {
      expect
        .soft(Math.abs(actualEdges[edge] - expectedEdges[edge]), `the ${edge} of the ${part.name}`)
        .toBeLessThanOrEqual(part.positionTolerance ?? POSITION_TOLERANCE);
    }
  }
};

/** Parameters of {@link compareParts}. */
interface ComparePartsParams extends CheckPartPlacesParams {
  /** Name of the file of the capture, without its `.png` extension. */
  captureName: string;
  /** Share of the pixels of a part that may differ, unless the part gives its own. */
  maxDifferingRatio?: number;
}

/**
 * Compares each part of the page with the same part of the capture, but those compared by their
 * place alone: pixel by pixel, its label left out when the part asks, or by the box of its ink.
 * Each comparison is a soft assertion, so that one run lists every part that differs.
 */
const compareParts = async ({
  page,
  captureName,
  parts,
  maxDifferingRatio = MAX_DIFFERING_RATIO
}: ComparePartsParams) => {
  const comparedParts = parts.filter(part => part.comparison !== 'place');
  const screenshots: { part: CapturePart; screenshotBase64: string; maskedBox?: Box }[] = [];

  // Every screenshot first: the comparison page replaces the page of the app.
  for (const part of comparedParts) {
    const locator = page.locator(part.selector);
    const actual = roundBox(await getBox(locator));
    const maskedBox = part.masksLabel
      ? growBox({ box: await getLabelBox(locator), margin: LABEL_MASK_MARGIN })
      : undefined;

    screenshots.push({
      part,
      maskedBox,
      screenshotBase64: await takeScreenshot({
        page,
        box: { ...actual, width: part.captureBox.width, height: part.captureBox.height }
      })
    });
  }

  for (const { part, screenshotBase64, maskedBox } of screenshots) {
    const images = { page, screenshotBase64, captureName };

    if (part.comparison === 'ink') {
      const { ours, theirs } = await measureInkBoxes({ ...images, box: part.captureBox });
      const ink = `the ink of the ${part.name}`;
      const getInkX = (box: Box) => (part.isCentered ? box.x + box.width / 2 : box.x);

      expect
        .soft(
          Math.abs(getInkX(ours) - getInkX(theirs)),
          `the ${part.isCentered ? 'center' : 'left'} of ${ink}`
        )
        .toBeLessThanOrEqual(POSITION_TOLERANCE);
      expect
        .soft(Math.abs(ours.y - theirs.y), `the top of ${ink}`)
        .toBeLessThanOrEqual(POSITION_TOLERANCE);
      expect
        .soft(Math.abs(ours.width - theirs.width), `the width of ${ink}`)
        .toBeLessThanOrEqual(part.inkWidthTolerance ?? INK_WIDTH_TOLERANCE);
      expect
        .soft(Math.abs(ours.height - theirs.height), `the height of ${ink}`)
        .toBeLessThanOrEqual(part.inkHeightTolerance ?? POSITION_TOLERANCE);
      continue;
    }

    const { compared, differing } = await countDifferingPixels({
      ...images,
      captureBox: part.captureBox,
      maskedBox
    });

    expect
      .soft(differing / compared, `${differing} of ${compared} pixels of the ${part.name} differ`)
      .toBeLessThanOrEqual(part.maxDifferingRatio ?? maxDifferingRatio);
  }
};

/**
 * A capture of an error page, and the places measured on it with Pillow: the center of the sign of
 * the logo, the vertical center of the GitHub logo, and the parts compared one by one.
 */
interface ErrorPageCapture {
  /** Name of the file of the capture, without its `.png` extension. */
  name: string;
  /** Address of the page, as `vite preview` serves its file. */
  address: string;
  /**
   * Opens the page at the state of the capture, for a page that its address alone does not show,
   * such as a screen of a shared session. @default going to the address
   */
  open?: (page: Page) => Promise<void>;
  /** Size of the capture, at which the page opens. */
  viewport: { width: number; height: number };
  /** Center of the sign of the logo, on the capture. */
  logoMarkCenter: Point;
  /**
   * Vertical center of the GitHub logo of the footer, on the capture; left out when the capture
   * places the footer apart from the other screens of its frame.
   */
  githubLogoCenterY?: number;
  /** The parts compared one by one. */
  parts: readonly CapturePart[];
}

/**
 * The captures of the static error pages. The pages round the gaps of the mockups to the spacing
 * tokens, and draw the GitHub link of the footer in the label style with a 20px logo (journal J36).
 *
 * On Error404, the screen of the calculator, on the left of the text, keeps the width, the height
 * and the result of the screen of the calculator, as the capture does since the answer to
 * the first deviation on #113; its text is left to the other tests, and its four edges are
 * checked. The column of the text takes `calc-width` too, as the capture does since the answer to
 * deviation CALC-199.
 *
 * On ErrorServer, the title takes the heading style of a page on a phone, 24/30 where the mockup
 * writes 26/32 (second deviation on #113), which moves the column up by 3px: the parts under the
 * header are checked from their left and right edges, and compared at their own place. The tile
 * draws its cloud at space-8, 32px for the 30px of the mockup (journal J24).
 */
const ERROR_PAGE_CAPTURES: readonly ErrorPageCapture[] = [
  {
    name: 'Error404',
    address: NOT_FOUND_PATH,
    viewport: { width: 1440, height: 900 },
    logoMarkCenter: { x: 62, y: 38 },
    githubLogoCenterY: 854,
    parts: [
      {
        name: 'screen',
        selector: '.e-screen',
        captureBox: { x: 264, y: 359, width: 424, height: 164 },
        comparison: 'place',
        checkedEdges: ['x', 'y', 'right', 'bottom']
      },
      {
        name: 'title',
        selector: '.error-page__title',
        captureBox: { x: 752, y: 360, width: 424, height: 38 },
        comparison: 'ink',
        checkedEdges: ['x', 'y'],
        inkWidthTolerance: LONG_LINE_INK_WIDTH_TOLERANCE
      },
      {
        name: 'sentence',
        selector: '.error-page__text',
        captureBox: { x: 752, y: 414, width: 424, height: 44 },
        comparison: 'ink',
        checkedEdges: ['x', 'y'],
        inkWidthTolerance: LONG_LINE_INK_WIDTH_TOLERANCE
      },
      {
        name: 'button',
        selector: '.e-btn',
        captureBox: { x: 752, y: 474, width: 207, height: 48 },
        checkedEdges: ['x', 'y', 'right', 'bottom'],
        masksLabel: true
      }
    ]
  },
  {
    name: 'ErrorServer',
    address: SERVICE_UNAVAILABLE_PATH,
    viewport: { width: 390, height: 844 },
    logoMarkCenter: { x: 28, y: 36 },
    githubLogoCenterY: 798,
    parts: [
      {
        name: 'pill',
        selector: '.e-pill',
        captureBox: { x: 271, y: 22, width: 103, height: 28 },
        checkedEdges: ['x', 'y', 'right', 'bottom'],
        masksLabel: true,
        // Linux writes « Hors ligne » wider, which moves the right end of the pill: 4.7 % of its
        // pixels differ there, the label left out, and less than 1.5 % on macOS.
        maxDifferingRatio: 0.06
      },
      {
        name: 'tile',
        selector: '.error-page__icon',
        captureBox: { x: 16, y: 187, width: 64, height: 64 },
        checkedEdges: ['x', 'right'],
        // The cloud at space-8, 32px for the 30px of the mockup (journal J24): 4.7 % of the pixels
        // of the tile differ, on macOS as on Linux.
        maxDifferingRatio: 0.06
      },
      {
        name: 'sentence',
        selector: '.error-page__text',
        captureBox: { x: 16, y: 387, width: 358, height: 88 },
        comparison: 'ink',
        checkedEdges: ['x', 'right'],
        inkWidthTolerance: LONG_LINE_INK_WIDTH_TOLERANCE
      },
      {
        name: 'button « Continuer hors ligne »',
        selector: '.e-btn--primary',
        captureBox: { x: 16, y: 495, width: 358, height: 48 },
        checkedEdges: ['x', 'right'],
        masksLabel: true
      },
      {
        name: 'button « Réessayer »',
        selector: '.e-btn:not(.e-btn--primary)',
        captureBox: { x: 16, y: 553, width: 358, height: 48 },
        checkedEdges: ['x', 'right'],
        masksLabel: true
      },
      {
        name: 'error code',
        selector: '.error-page__code',
        captureBox: { x: 16, y: 621, width: 358, height: 32 },
        comparison: 'ink',
        checkedEdges: ['x', 'right']
      }
    ]
  }
];

/** Opens « Rejoindre » of a session of Adam and Sarah, Karim typed, its field left. */
const openJoinScreen = async (page: Page) => {
  await routeSession({ page, answer: answerAsRunningSession });
  await page.goto(SESSION_ADDRESS);

  const field = page.getByRole('textbox', { name: 'Votre prénom' });

  await field.fill('Karim');
  await field.blur();
};

/** Opens Connecting while it enters the session of Adam, once the connection is slow. */
const openSlowConnectingScreen = async (page: Page) => {
  await routeSession({
    page,
    answer: request =>
      request.type === 'peek' ? [{ type: 'preview', participants: [SESSION_HOST] }] : []
  });
  await page.goto(SESSION_ADDRESS);
  await page.getByRole('textbox', { name: 'Votre prénom' }).fill('Karim');
  await page.getByRole('button', { name: 'Rejoindre la session' }).click();
  await expect(page.locator('.e-banner')).toBeVisible();
};

/** Opens the page of a session that Adam ended, its title left. */
const openEndedSessionScreen = async (page: Page) => {
  await routeSession({
    page,
    answer: () => [{ type: 'closed', reason: 'ended', hostName: SESSION_HOST.name }]
  });
  await page.goto(SESSION_ADDRESS);

  const title = page.getByRole('heading', { level: 1 });

  await expect(title).toBeVisible();
  await title.blur();
};

/** The calculator of a session after `1 800 ÷ 8`, as CollabMobile shows it. */
const DIVISION_PENDING_CALCULATOR = {
  engine: {
    ...EMPTY_SESSION_CALCULATOR.engine,
    accumulator: '1800',
    pendingOperator: '/',
    entry: '8'
  },
  expression: {
    terms: [
      { type: 'number', value: '1800' },
      { type: 'operator', operator: '/' }
    ],
    percentOf: null
  }
};

/** When Sarah pressed `=` for `35 × 4` on the Collab capture: 11:02 of a day. */
const COLLAB_FIRST_RESULT_AT = new Date(2026, 11, 8, 11, 2);

/** When Adam pressed `=` for `2 400 ÷ 12` on the Collab capture: 11:05 of the same day. */
const COLLAB_SECOND_RESULT_AT = new Date(2026, 11, 8, 11, 5);

/**
 * Time given to a key lit by another participant to go dark, and to its particles to go: longer
 * than `dur-release`.
 */
const PEER_KEY_REST_MS = 2_000;

/** Share of the width of a key where the Collab mockup puts the cursor of Sarah, from its left. */
const COLLAB_CURSOR_KEY_X = 0.55;

/**
 * Opens the shared calculator of Adam as the Collab capture shows it: Sarah typed 1800, her cursor
 * on ÷, after `35 × 4` by Sarah at 11:02 and `2 400 ÷ 12` by Adam at 11:05, Inviter closed.
 */
const openCollabScreen = async (page: Page) => {
  await page.clock.install({ time: COLLAB_FIRST_RESULT_AT });

  const session = await routeSession({ page, answer: answerAsHostedSession });

  await page.goto('/');
  await (await createSessionAsAdam(page)).getByRole('button', { name: 'Fermer' }).click();
  session.send(
    buildSessionResult({
      operands: ['35', '4'],
      operator: '*',
      result: '140',
      by: SESSION_GUEST.id
    })
  );
  await page.clock.setSystemTime(COLLAB_SECOND_RESULT_AT);
  session.send(
    buildSessionResult({
      operands: ['2400', '12'],
      operator: '/',
      result: '200',
      by: SESSION_HOST.id
    })
  );
  session.send({
    type: 'state',
    calculator: buildSessionCalculator('1800'),
    key: 'digit-0',
    by: SESSION_GUEST.id
  });
  await expect(page.locator('.key-author')).toHaveText('SSarah');
  await page.clock.runFor(PEER_KEY_REST_MS);

  const body = await getBox(page.getByRole('region', { name: CALCULATOR_NAME }));
  const key = await getBox(page.locator('[data-key-id="operator-/"]'));

  session.send({
    type: 'cursor',
    participantId: SESSION_GUEST.id,
    position: {
      x: (key.x + key.width * COLLAB_CURSOR_KEY_X - body.x) / body.width,
      y: (key.y + key.height / 2 - body.y) / body.height
    }
  });
  await expect(page.locator('.e-cursor')).toHaveText('Sarah');
};

/**
 * Opens the shared calculator of Adam on a phone as the CollabMobile capture shows it: Sarah typed
 * `1 800 ÷ 8`, her 8 lit with her initial, the clock stopped while it shows.
 */
const openCollabMobileScreen = async (page: Page) => {
  await page.clock.install();

  const session = await routeSession({ page, answer: answerAsHostedSession });

  await page.goto('/');
  await (await createSessionAsAdam(page)).getByRole('button', { name: 'Fermer' }).click();
  await page.clock.pauseAt(Date.now() + PEER_KEY_REST_MS);
  session.send({
    type: 'state',
    calculator: DIVISION_PENDING_CALCULATOR,
    key: 'digit-8',
    by: SESSION_GUEST.id
  });
  await expect(page.locator('.e-key__peer-initial')).toHaveText('S');
  // The clock stops the timers only: the key reaches its lit state through a CSS transition.
  await page
    .locator('[data-key-id="digit-8"]')
    .evaluate(key => Promise.all(key.getAnimations().map(animation => animation.finished)));
};

/**
 * Distance in pixels allowed between a part of Join above its buttons and the same part on its
 * capture: the 10px between the two buttons of the mockup take space-3 (journal J36), 2px more,
 * which moves the centered column 1.5px up, half a pixel of its centering included.
 */
const JOIN_COLUMN_POSITION_TOLERANCE = 2;

/** Distance in pixels allowed between the width of the ink of the sentence of Join and its capture. */
const JOIN_SENTENCE_INK_WIDTH_TOLERANCE = 10;

/**
 * The captures of the screens of a shared session, which take the frame of the error pages, each
 * opened with a fake session. Their parts are checked from their left and right edges, and
 * compared at their own place.
 *
 * On Join, whose capture holds « Me connecter d'abord » and places the footer where the other
 * screens do since the answer to deviation CALC-250, the parts are also checked from their top,
 * those above the buttons within {@link JOIN_COLUMN_POSITION_TOLERANCE}.
 *
 * On Connecting, the title takes the title style, 18/24, as the capture does since the answer to
 * deviation CALC-251: its place is left to the unit tests.
 *
 * On ErrorSession, the title takes the heading style of a page on a phone, as on ErrorServer
 * (second deviation on #113), and is left out.
 *
 * On Collab, only the logo of the header is compared, although the capture draws « Raccourcis
 * clavier », « Historique » and the spacing of the solo screen since the answer to deviation
 * CALC-296. The panel is checked from its edges, and its parts one by one, without the pill
 * « Synchronisé », as the capture does since the answer to deviation CALC-294.
 *
 * On CollabMobile, key 8 of Sarah is compared with the keys, her initial space-1 past its corner,
 * the 6px of the mockup rounded (journal J24), 2px nearer.
 */
const SESSION_CAPTURES: readonly ErrorPageCapture[] = [
  {
    name: 'Join',
    address: SESSION_ADDRESS,
    open: openJoinScreen,
    viewport: { width: 390, height: 844 },
    logoMarkCenter: { x: 28, y: 36 },
    githubLogoCenterY: 798,
    parts: [
      {
        name: 'avatars',
        selector: '.e-presence',
        captureBox: { x: 141, y: 167, width: 108, height: 56 },
        checkedEdges: ['x', 'y', 'right'],
        positionTolerance: JOIN_COLUMN_POSITION_TOLERANCE,
        // Linux draws the initials its own way: 2.1 % of the pixels differ there, under 1.5 % on
        // macOS.
        maxDifferingRatio: 0.03
      },
      {
        name: 'title',
        selector: '.session-join__title',
        captureBox: { x: 16, y: 239, width: 358, height: 60 },
        comparison: 'ink',
        checkedEdges: ['x', 'y', 'right'],
        positionTolerance: JOIN_COLUMN_POSITION_TOLERANCE,
        inkWidthTolerance: LONG_LINE_INK_WIDTH_TOLERANCE,
        isCentered: true
      },
      {
        name: 'sentence',
        selector: '.session-join__text',
        captureBox: { x: 16, y: 315, width: 358, height: 44 },
        comparison: 'ink',
        checkedEdges: ['x', 'y', 'right'],
        positionTolerance: JOIN_COLUMN_POSITION_TOLERANCE,
        // Linux writes its longest line 9px wider than the capture, macOS less than 6px.
        inkWidthTolerance: JOIN_SENTENCE_INK_WIDTH_TOLERANCE,
        isCentered: true
      },
      {
        name: 'field',
        selector: '.session-join__input',
        captureBox: { x: 16, y: 404, width: 358, height: 48 },
        checkedEdges: ['x', 'y', 'right'],
        positionTolerance: JOIN_COLUMN_POSITION_TOLERANCE
      },
      {
        name: 'help',
        selector: '.e-field__help',
        captureBox: { x: 16, y: 456, width: 358, height: 16 },
        comparison: 'ink',
        checkedEdges: ['x', 'y', 'right'],
        positionTolerance: JOIN_COLUMN_POSITION_TOLERANCE
      },
      {
        name: 'button « Rejoindre la session »',
        selector: '.e-btn--primary',
        captureBox: { x: 16, y: 496, width: 358, height: 48 },
        checkedEdges: ['x', 'y', 'right'],
        positionTolerance: JOIN_COLUMN_POSITION_TOLERANCE,
        masksLabel: true
      },
      {
        name: "button « Me connecter d'abord »",
        selector: '.session-join .e-btn:not(.e-btn--primary)',
        captureBox: { x: 16, y: 554, width: 358, height: 48 },
        checkedEdges: ['x', 'y', 'right'],
        masksLabel: true
      },
      {
        name: 'footnote',
        selector: '.session-join__footnote',
        captureBox: { x: 16, y: 626, width: 358, height: 48 },
        comparison: 'ink',
        checkedEdges: ['x', 'y', 'right'],
        inkWidthTolerance: LONG_LINE_INK_WIDTH_TOLERANCE,
        isCentered: true
      }
    ]
  },
  {
    name: 'Connecting',
    address: SESSION_ADDRESS,
    open: openSlowConnectingScreen,
    viewport: { width: 390, height: 844 },
    logoMarkCenter: { x: 28, y: 36 },
    githubLogoCenterY: 798,
    parts: [
      {
        name: 'core',
        selector: '.session-connecting__core',
        captureBox: { x: 159, y: 270, width: 72, height: 72 },
        checkedEdges: ['x', 'right'],
        // Under reduced motion, the spinner stands still with its arc at the top, where the capture
        // caught it at the bottom: 2.5 % of the pixels of the core differ, on macOS as on Linux.
        // Its ring has the 2px of the design system, as the capture since deviation CALC-251.
        maxDifferingRatio: 0.03
      },
      {
        name: 'banner',
        selector: '.e-banner',
        captureBox: { x: 16, y: 406, width: 358, height: 60 },
        checkedEdges: ['x', 'right'],
        masksLabel: true
      },
      {
        name: 'sentence of the banner',
        selector: '.e-banner span',
        captureBox: { x: 64, y: 418, width: 294, height: 36 },
        comparison: 'ink',
        checkedEdges: ['x', 'right']
      },
      {
        name: 'button « Calculer seul en attendant »',
        selector: '.e-btn',
        captureBox: { x: 16, y: 478, width: 358, height: 48 },
        checkedEdges: ['x', 'right'],
        masksLabel: true
      },
      {
        name: 'link « Annuler »',
        selector: '.session-connecting__cancel',
        captureBox: { x: 161, y: 733, width: 68, height: 44 },
        comparison: 'ink',
        checkedEdges: ['x', 'right']
      }
    ]
  },
  {
    name: 'ErrorSession',
    address: SESSION_ADDRESS,
    open: openEndedSessionScreen,
    viewport: { width: 390, height: 844 },
    logoMarkCenter: { x: 28, y: 36 },
    githubLogoCenterY: 798,
    parts: [
      {
        name: 'tile',
        selector: '.session-error__icon',
        captureBox: { x: 16, y: 256, width: 64, height: 64 },
        checkedEdges: ['x', 'y', 'right', 'bottom'],
        // The people at space-8, 32px for the 30px of the mockup, as the cloud of ErrorServer
        // (journal J24).
        maxDifferingRatio: 0.06
      },
      {
        name: 'sentence',
        selector: '.session-error__text',
        captureBox: { x: 16, y: 392, width: 358, height: 66 },
        comparison: 'ink',
        checkedEdges: ['x', 'right'],
        inkWidthTolerance: LONG_LINE_INK_WIDTH_TOLERANCE
      },
      {
        name: 'button « Ouvrir la calculatrice »',
        selector: '.e-btn--primary',
        captureBox: { x: 16, y: 478, width: 358, height: 48 },
        checkedEdges: ['x', 'right'],
        masksLabel: true
      },
      {
        name: 'button « Voir mon historique »',
        selector: '.e-btn:not(.e-btn--primary)',
        captureBox: { x: 16, y: 536, width: 358, height: 48 },
        checkedEdges: ['x', 'right'],
        masksLabel: true
      }
    ]
  },
  {
    name: 'Collab',
    address: '/',
    open: openCollabScreen,
    viewport: { width: 1440, height: 900 },
    logoMarkCenter: { x: 62, y: 46 },
    githubLogoCenterY: 854,
    parts: [
      {
        name: 'body',
        selector: '.e-calc',
        captureBox: { x: 302, y: 132, width: 424, height: 636 },
        checkedEdges: ['x', 'y', 'right', 'bottom']
      },
      {
        // The label stands space-3 from the top of the screen, the 14px of the mockup rounded,
        // 2px higher, and its name space-2 from the avatar, 2px further than the 6px of the
        // mockup (journal J24): it is checked from its left, and its ink from its own box.
        name: 'author of the last key',
        selector: '.key-author',
        captureBox: { x: 342, y: 170, width: 63, height: 20 },
        comparison: 'ink',
        checkedEdges: ['x']
      },
      {
        name: 'arrow of the cursor of Sarah',
        selector: '.e-cursor',
        captureBox: { x: 664, y: 372, width: 20, height: 20 },
        checkedEdges: ['x', 'y']
      },
      {
        // Filled with the color of Sarah, the tag is all ink: its ink box is its frame, whose
        // width follows the name, which Linux writes its own way (5.8 % of the pixels of the
        // cursor differ there, 1.5 % on macOS).
        name: 'name tag of the cursor of Sarah',
        selector: '.e-cursor__flag',
        captureBox: { x: 680, y: 388, width: 51, height: 19 },
        comparison: 'ink',
        checkedEdges: ['x', 'y']
      },
      {
        name: 'panel',
        selector: '.session-history',
        captureBox: { x: 758, y: 130, width: 380, height: 640 },
        comparison: 'place',
        checkedEdges: ['x', 'y', 'right', 'bottom']
      },
      {
        name: 'title of the panel',
        selector: '.session-history .history__title',
        captureBox: { x: 782, y: 154, width: 221, height: 24 },
        comparison: 'ink',
        checkedEdges: ['x', 'y']
      },
      {
        // The expression writes the thousands of 2 400 with the narrow space of Q27, where the
        // capture writes a space: the rest of the line stands further left, and 2.4 % of the
        // pixels differ on macOS, 2.5 % on Linux.
        name: 'row of Adam',
        selector: '.session-history .history-row:first-child',
        captureBox: { x: 782, y: 194, width: 332, height: 86 },
        checkedEdges: ['x', 'y', 'right'],
        maxDifferingRatio: 0.03
      },
      {
        // The rows stand space-3 apart, the 10px of the mockup rounded (journal J72): 2px lower.
        name: 'row of Sarah',
        selector: '.session-history .history-row:nth-child(2)',
        captureBox: { x: 782, y: 290, width: 332, height: 86 },
        checkedEdges: ['x', 'right']
      },
      {
        // The reminder names Sarah, the only guest, as the capture does (deviation CALC-294). Its
        // 12px text, bolder on macOS than on the capture, makes 10 % of its pixels differ: it is
        // compared by the box of its ink, which its three lines fill.
        name: 'reminder',
        selector: '.session-history .history__footer',
        captureBox: { x: 782, y: 698, width: 332, height: 48 },
        comparison: 'ink',
        checkedEdges: ['x', 'y', 'right', 'bottom']
      }
    ]
  },
  {
    name: 'CollabMobile',
    address: '/',
    open: openCollabMobileScreen,
    viewport: { width: 390, height: 844 },
    logoMarkCenter: { x: 28, y: 36 },
    githubLogoCenterY: 813.5,
    parts: [
      {
        // Linux writes the label a pixel narrower, which moves the frame of the pill by a pixel:
        // its dot and label are compared from its own left.
        name: 'pill « En direct »',
        selector: '.header .e-pill',
        captureBox: { x: 167, y: 22, width: 95, height: 28 },
        comparison: 'ink',
        checkedEdges: ['x', 'y', 'right']
      },
      {
        // The initials are drawn their own way: 3 % of the pixels differ on macOS, 2.3 % on Linux.
        name: 'avatars',
        selector: '.e-presence',
        captureBox: { x: 270, y: 22, width: 52, height: 28 },
        checkedEdges: ['x', 'y', 'right'],
        maxDifferingRatio: 0.035
      },
      {
        name: 'button « Historique »',
        selector: '.history-button',
        captureBox: { x: 330, y: 14, width: 44, height: 44 },
        checkedEdges: ['x', 'y', 'right', 'bottom']
      },
      {
        // The label writes « Sarah », where the capture writes « Sarah tape » (deviation
        // CALC-289): its place is checked, and its pixels with the screen.
        name: 'author of the last key',
        selector: '.key-author',
        captureBox: { x: 24, y: 80, width: 63, height: 20 },
        comparison: 'place',
        checkedEdges: ['x', 'y']
      },
      {
        name: 'screen',
        selector: '.e-screen',
        captureBox: { x: 16, y: 72, width: 358, height: 292 },
        checkedEdges: ['x', 'y', 'right', 'bottom']
      },
      {
        name: 'keys',
        selector: '.e-keys',
        captureBox: { x: 16, y: 380, width: 358, height: 368 },
        checkedEdges: ['x', 'y', 'right', 'bottom']
      },
      {
        name: 'button « Quitter »',
        selector: '.session-footer-tools__button:not(.session-footer-tools__button--invite)',
        captureBox: { x: 46, y: 749, width: 88, height: 44 },
        comparison: 'ink',
        checkedEdges: ['x', 'right']
      },
      {
        name: "button « Inviter quelqu'un d'autre »",
        selector: '.session-footer-tools__button--invite',
        captureBox: { x: 142, y: 749, width: 201, height: 44 },
        comparison: 'ink',
        checkedEdges: ['x', 'right']
      }
    ]
  }
];

for (const capture of [...ERROR_PAGE_CAPTURES, ...SESSION_CAPTURES]) {
  test.describe(`against the ${capture.name} capture, at ${capture.viewport.width}x${capture.viewport.height}`, () => {
    test.use({ viewport: capture.viewport });

    // Opens the page as on the capture, its fonts loaded and the mouse away from its buttons.
    const openAsCaptured = async (page: Page) => {
      await (capture.open ? capture.open(page) : page.goto(capture.address));
      await page.mouse.move(0, 0);
      await page.evaluate(() => document.fonts.ready);
    };

    test('places the logo sign and the GitHub logo as the capture does', async ({ page }) => {
      await openAsCaptured(page);
      await checkLogoMark({ page, center: capture.logoMarkCenter, viewport: capture.viewport });

      // The footer of a shared session holds its tools, with their own icons, on a phone.
      const githubLogo = await getBox(
        page.getByRole('contentinfo').getByRole('link').locator('svg')
      );

      if (capture.githubLogoCenterY === undefined) {
        return;
      }

      expect(
        Math.abs(githubLogo.y + githubLogo.height / 2 - capture.githubLogoCenterY),
        'the GitHub logo y'
      ).toBeLessThanOrEqual(POSITION_TOLERANCE);
    });

    test('writes the logo as the capture does, in its font, size and spacing', async ({ page }) => {
      await openAsCaptured(page);

      const logo = await getBox(page.locator('.e-logo'));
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

    test('places each part as the capture does', async ({ page }) => {
      await openAsCaptured(page);
      await checkPartPlaces({ page, parts: capture.parts });
    });

    test('draws each part as the capture does, its text included', async ({ page }) => {
      await openAsCaptured(page);
      await compareParts({ page, captureName: capture.name, parts: capture.parts });
    });
  });
}

/**
 * A capture of a screen of the accounts (T11a), how to reach its state, and the parts compared one
 * by one, each at the place measured on the capture, from the screenshots of the app.
 */
interface AccountCapture {
  /** Name of the file of the capture, without its `.png` extension. */
  name: string;
  /**
   * The state of the screen, in the titles of its tests, for a capture compared in several states
   * that the app never shows at once.
   */
  state?: string;
  /** Size of the capture, at which the page opens. */
  viewport: { width: number; height: number };
  /** Opens the screen in the state of the capture. */
  open: (page: Page) => Promise<void>;
  /** The parts compared one by one. */
  parts: readonly CapturePart[];
  /** Share of the pixels of a part that may differ, unless the part gives its own. */
  maxDifferingRatio: number;
}

/**
 * How much longer than on the capture « Calculer à plusieurs » is since CALC-411, which says what an
 * ended session keeps: three lines of 24px, which move the sections under it down.
 */
const PRIVACY_ADDED_TEXT_HEIGHT = 72;

/**
 * The tops of the sections of the Privacy capture, their title and their text, and the height of
 * their text, as measured on the capture: the page places them to the pixel, those under a longer
 * text moved down by what it adds. A text longer than on the capture is compared by its place
 * alone.
 */
const PRIVACY_SECTION_TOPS = [
  { title: 170, text: 202, textHeight: 48 },
  { title: 278, text: 310, textHeight: 96 },
  { title: 434, text: 466, textHeight: 96, addedTextHeight: PRIVACY_ADDED_TEXT_HEIGHT },
  { title: 590, text: 622, textHeight: 48, movedDownBy: PRIVACY_ADDED_TEXT_HEIGHT },
  { title: 698, text: 730, textHeight: 72, movedDownBy: PRIVACY_ADDED_TEXT_HEIGHT },
  { title: 830, text: 862, textHeight: 72, movedDownBy: PRIVACY_ADDED_TEXT_HEIGHT },
  // « Vos droits » with the data controller, which the capture draws since écart #337.
  { title: 962, text: 994, textHeight: 72, movedDownBy: PRIVACY_ADDED_TEXT_HEIGHT }
];

/**
 * Distance in pixels allowed between a back link and the same link on its capture: the mockups
 * put 6px between the arrow and the text, which the pages round to space-2, so the text stands 2px
 * right of the capture. The link is compared where its text matches, 2px left of its box.
 */
const BACK_LINK_POSITION_TOLERANCE = 2;

/**
 * Distance in pixels allowed between the width of the ink of a paragraph of the Privacy capture
 * and the same width on the capture. Linux spaces the glyphs of a line of 624px its own way: the
 * longest line of a paragraph stands up to 28px wider than on the capture, 6px on macOS. The
 * paragraphs break at the same words, which the height of their ink checks to the pixel, as their
 * left and their top.
 */
const PARAGRAPH_INK_WIDTH_TOLERANCE = 32;

/**
 * The captures of the accounts. Their texts are those of the mockups, with the user of the
 * mockups, whose session `signInAsMockupUser` serves. The texts alone, whose glyphs Linux spaces
 * its own way, are compared by the box of their ink, and the rest pixel by pixel: up to 5.5 % of
 * their pixels differ on macOS, where the text is bolder than on the captures, and up to 9.1 % on
 * Linux. The CI runs on Linux: measure a new tolerance there too, in the image of Playwright.
 */
const ACCOUNT_CAPTURES: readonly AccountCapture[] = [
  {
    // The dialog alone, in the middle of the window, the focus away from « Fermer ».
    name: 'SignIn',
    viewport: { width: 720, height: 640 },
    open: async page => {
      await page.goto('/');
      await page
        .getByRole('navigation', { name: 'Outils' })
        .getByRole('button', { name: SIGN_IN_NAME })
        .click();

      const dialog = page.getByRole('dialog', { name: SIGN_IN_NAME });

      await expect(dialog).toBeVisible();
      await dialog.evaluate(element =>
        Promise.all(element.getAnimations().map(animation => animation.finished))
      );
      await dialog.getByRole('button', { name: 'Fermer' }).blur();
    },
    maxDifferingRatio: 0.06,
    parts: [
      {
        name: 'dialog',
        selector: 'dialog[open]',
        captureBox: { x: 140, y: 148, width: 440, height: 346 },
        checkedEdges: ['x', 'y', 'right', 'bottom'],
        // The dialog is mostly text: 5.5 % of its pixels differ on macOS, 8.5 % on Linux.
        maxDifferingRatio: 0.09
      }
    ]
  },
  {
    // The dialog alone at the first sign-in of a device with 12 calculations, the focus away from
    // « Ajouter à mon compte ». The rows round the 10px of the mockup to space-3, and the lines take
    // the heights of the tokens where the mockup leaves them to the browser: the dialog is 9px
    // higher, its top 5px above the capture's, and its parts stand up to 5px higher or lower:
    // they are placed by their left and right edges, and « et 9 autres », 3px higher under the
    // rows, by its place. Line 1 of the text breaks before « Les », which the capture holds by a
    // pixel: the text is compared by its place too.
    name: 'Import',
    viewport: { width: 720, height: 680 },
    open: async page => {
      await seedHistoryEntries({ page, entries: IMPORT_DEVICE_ENTRIES });
      await signInAsMockupUser(page);
      await page.goto('/');

      const dialog = page.getByRole('dialog', { name: IMPORT_DIALOG_NAME });

      await expect(dialog.getByRole('listitem')).toHaveCount(3);
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    },
    maxDifferingRatio: 0.06,
    parts: [
      {
        name: 'dialog',
        selector: 'dialog[open]',
        captureBox: { x: 120, y: 100, width: 480, height: 481 },
        comparison: 'place',
        checkedEdges: ['x', 'y', 'right', 'bottom'],
        positionTolerance: 5
      },
      {
        name: 'avatar',
        selector: 'dialog[open] .e-avatar',
        captureBox: { x: 144, y: 124, width: 40, height: 40 },
        checkedEdges: ['x', 'right']
      },
      {
        name: 'welcome',
        selector: 'dialog[open] h2',
        captureBox: { x: 196, y: 124, width: 160, height: 24 },
        comparison: 'ink',
        checkedEdges: ['x']
      },
      {
        name: 'email',
        selector: '.history-import__email',
        captureBox: { x: 196, y: 148, width: 160, height: 17 },
        comparison: 'ink',
        checkedEdges: ['x']
      },
      {
        name: 'text',
        selector: '.history-import__text',
        captureBox: { x: 144, y: 181, width: 432, height: 44 },
        comparison: 'place',
        checkedEdges: ['x', 'right']
      },
      ...[0, 1, 2].map(index => ({
        name: `row ${index + 1}`,
        selector: `.history-import__row >> nth=${index}`,
        captureBox: { x: 144, y: 241 + index * 43, width: 432, height: 43 },
        comparison: 'place' as const,
        checkedEdges: ['x', 'right'] as const
      })),
      {
        name: '« et 9 autres »',
        selector: '.history-import__others',
        captureBox: { x: 144, y: 370, width: 432, height: 27 },
        comparison: 'place',
        checkedEdges: ['x', 'right']
      },
      ...['Ajouter à mon compte', 'Ne pas importer'].map((name, index) => ({
        name: `button « ${name} »`,
        selector: `dialog[open] button >> nth=${index}`,
        captureBox: { x: 144, y: 413 + index * 64, width: 432, height: 48 },
        checkedEdges: ['x', 'right'] as const
      })),
      {
        // A line of 424px, whose ink stands 4px wider than on the capture on Linux, 3px at most on
        // macOS.
        name: 'note',
        selector: '.history-import__note',
        captureBox: { x: 144, y: 541, width: 432, height: 16 },
        comparison: 'ink',
        checkedEdges: ['x', 'right'],
        inkWidthTolerance: LONG_LINE_INK_WIDTH_TOLERANCE
      }
    ]
  },
  {
    // The history of the account at its first load, the request of the history left unanswered:
    // the pill on the right of the title, then the skeletons. The rows keep the empty column of the
    // result, space-3 from the calculation where the mockup leaves 10px: their lines stand up to
    // 2px left of the capture's ends. The skeletons are compared by their places: the capture took
    // their shine at a moment of its own.
    name: 'Loading',
    state: 'while the history loads',
    viewport: { width: 1440, height: 900 },
    open: async page => {
      await signInAsMockupUser(page);
      await page.route(`**${HISTORY_API_PATH}**`, () => undefined);
      await page.goto('/');
      await expect(page.locator('.history-skeleton')).toBeVisible();
    },
    maxDifferingRatio: 0.06,
    parts: [
      {
        name: 'title',
        selector: '.history h2',
        captureBox: { x: 782, y: 156, width: 99, height: 24 },
        comparison: 'ink',
        checkedEdges: ['x', 'y']
      },
      {
        name: 'pill',
        selector: '.history .e-pill',
        captureBox: { x: 963, y: 154, width: 151, height: 28 },
        checkedEdges: ['x', 'y', 'right', 'bottom'],
        // Linux writes « Synchronisation… » its own way: 11.4 % of the pixels of the pill differ
        // with its label, 3.6 % without, which moves its right end; none on macOS.
        masksLabel: true,
        maxDifferingRatio: 0.05
      },
      {
        name: 'search',
        selector: '.history-skeleton__search',
        captureBox: { x: 782, y: 198, width: 332, height: 40 },
        comparison: 'place',
        checkedEdges: ['x', 'y', 'right', 'bottom']
      },
      {
        name: 'heading of the day',
        selector: '.history-skeleton__heading',
        captureBox: { x: 782, y: 254, width: 80, height: 12 },
        comparison: 'place',
        checkedEdges: ['x', 'y', 'right', 'bottom']
      },
      ...[180, 139, 203, 160].flatMap((lineWidth, index) => [
        {
          name: `row ${index + 1}`,
          selector: `.history-skeleton__row >> nth=${index}`,
          captureBox: { x: 782, y: 282 + index * 70, width: 332, height: 54 },
          comparison: 'place' as const,
          checkedEdges: ['x', 'y', 'right', 'bottom'] as const
        },
        {
          name: `line of row ${index + 1}`,
          selector: `.history-skeleton__line >> nth=${index}`,
          captureBox: { x: 798, y: 298 + index * 70, width: lineWidth, height: 14 },
          comparison: 'place' as const,
          checkedEdges: ['x', 'y', 'right', 'bottom'] as const,
          positionTolerance: 2
        }
      ])
    ]
  },
  {
    // The header while the app asks the Worker for the session, its request left unanswered: the
    // skeleton of the avatar, last of the tools, which the header keeps, as the capture now draws
    // them (écart #326).
    name: 'Loading',
    state: 'while the session is checked',
    viewport: { width: 1440, height: 900 },
    open: async page => {
      await signInAsMockupUser(page);
      await page.route(`**${AUTH_PATHS.session}`, () => undefined);
      await page.goto('/');
      await expect(page.locator('.account-skeleton')).toBeVisible();
    },
    maxDifferingRatio: 0.06,
    parts: [
      {
        name: 'avatar',
        selector: '.account-skeleton__avatar',
        captureBox: { x: 1348, y: 24, width: 44, height: 44 },
        comparison: 'place',
        checkedEdges: ['x', 'y', 'right', 'bottom']
      }
    ]
  },
  {
    // The menu open under the avatar, last of the tools, without the pill « Synchronisé », which
    // only the history shows (écart #315).
    name: 'MainSignedIn',
    viewport: { width: 1440, height: 900 },
    open: async page => {
      await signInAsMockupUser(page);
      await page.goto('/');
      await page.getByRole('button', { name: AVATAR_NAME }).click();

      const menu = page.getByRole('menu', { name: AVATAR_NAME });

      await expect(menu).toBeVisible();
      await menu.getByRole('menuitem').first().blur();
    },
    maxDifferingRatio: 0.06,
    parts: [
      {
        name: 'avatar',
        selector: '.account-menu-button__avatar',
        captureBox: { x: 1348, y: 24, width: 44, height: 44 },
        checkedEdges: ['x', 'y', 'right', 'bottom']
      },
      {
        name: 'menu',
        selector: '.e-menu',
        captureBox: { x: 1112, y: 75, width: 280, height: 231 },
        comparison: 'place',
        checkedEdges: ['x', 'y', 'right', 'bottom']
      },
      {
        name: 'name',
        selector: '.account-menu__name',
        captureBox: { x: 1132, y: 93, width: 240, height: 22 },
        comparison: 'ink',
        checkedEdges: ['x', 'y', 'right']
      },
      {
        // The first line: the mockup leaves the height of the lines to the browser, 16px, where
        // the app takes lh-label, 18px, which moves « Google » 2px lower.
        name: 'details',
        selector: '.account-menu__details',
        captureBox: { x: 1132, y: 113, width: 240, height: 18 },
        comparison: 'ink',
        checkedEdges: ['x', 'y', 'right']
      },
      ...['Mon compte', 'Raccourcis clavier', 'Se déconnecter'].map((name, index) => ({
        name: `item « ${name} »`,
        selector: `[role=menuitem] >> nth=${index}`,
        captureBox: { x: 1120, y: 166 + index * 44, width: 264, height: 44 },
        checkedEdges: ['x', 'y', 'right'] as const
      }))
    ]
  },
  {
    // The card from its top, without the pill and the counts, as the capture now draws it (écart
    // #328), then the switch below the field, on, as the account keeps settings, and the export
    // above « Se déconnecter ». The page places each part down to the export as the capture does;
    // from « Se déconnecter » on, it stands 2px to 9px lower, as the page rounds the 10px gaps of
    // the mockup to space-3, and is placed by its left and right edges.
    name: 'Account',
    viewport: { width: 720, height: 1060 },
    open: async page => {
      await signInAsMockupUser(page);
      await page.route(`**${AUTH_PATHS.session}`, route =>
        route.fulfill({
          json: {
            ...MOCKUP_SESSION,
            user: { ...MOCKUP_SESSION.user, settings: '{"effects":null}' }
          }
        })
      );
      await page.goto(ACCOUNT_PATH);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    },
    maxDifferingRatio: 0.03,
    parts: [
      {
        name: 'card',
        selector: 'main.account',
        captureBox: { x: 40, y: 40, width: 640, height: 629 },
        comparison: 'place',
        checkedEdges: ['x', 'y', 'right']
      },
      {
        name: 'back link',
        selector: '.account__back',
        captureBox: { x: 62, y: 64, width: 173, height: 44 },
        checkedEdges: ['x', 'y'],
        positionTolerance: BACK_LINK_POSITION_TOLERANCE,
        // The arrow stands 2px right of the capture: 2.6 % of the pixels differ on macOS, 4.3 % on
        // Linux.
        maxDifferingRatio: 0.05
      },
      {
        name: 'avatar',
        selector: 'main .e-avatar',
        captureBox: { x: 64, y: 128, width: 56, height: 56 },
        checkedEdges: ['x', 'y', 'right', 'bottom']
      },
      {
        name: 'name',
        selector: '.account__name',
        captureBox: { x: 136, y: 133, width: 265, height: 30 },
        comparison: 'ink',
        checkedEdges: ['x', 'y']
      },
      {
        name: 'details',
        selector: '.account__details',
        captureBox: { x: 136, y: 163, width: 265, height: 18 },
        comparison: 'ink',
        checkedEdges: ['x', 'y']
      },
      {
        name: 'field of the first name',
        selector: 'main form.e-field',
        captureBox: { x: 64, y: 204, width: 592, height: 65 },
        checkedEdges: ['x', 'y', 'right']
      },
      {
        name: 'label of the switch',
        selector: '.account-setting__label',
        captureBox: { x: 64, y: 292, width: 240, height: 22 },
        comparison: 'ink',
        checkedEdges: ['x', 'y']
      },
      {
        name: 'hint of the switch',
        selector: '.account-setting__hint',
        captureBox: { x: 64, y: 312, width: 259, height: 18 },
        comparison: 'ink',
        checkedEdges: ['x', 'y'],
        // The capture draws the muted glyphs thinner: the top of « Effets » and the tails of « q »
        // and « pp » stay under INK_THRESHOLD there, which makes its ink 2px shorter than on the
        // page.
        inkHeightTolerance: 2
      },
      {
        name: 'switch « Synchroniser aussi les réglages »',
        selector: 'main .e-switch',
        captureBox: { x: 612, y: 297, width: 44, height: 28 },
        checkedEdges: ['y', 'right']
      },
      {
        name: 'button « Exporter mon historique (CSV) »',
        selector: 'main a.e-btn[download]',
        captureBox: { x: 64, y: 374, width: 592, height: 48 },
        checkedEdges: ['x', 'y', 'right'],
        // Linux writes the label its own way: 4.3 % of the pixels of the button differ with it,
        // none without it, on Linux as on macOS.
        masksLabel: true
      },
      {
        name: 'button « Se déconnecter »',
        selector: 'main button.e-btn:not(.e-btn--danger)',
        captureBox: { x: 64, y: 432, width: 592, height: 48 },
        checkedEdges: ['x', 'right']
      },
      {
        name: 'title of the deletion',
        selector: '.account__deletion-title',
        captureBox: { x: 64, y: 520, width: 592, height: 22 },
        comparison: 'ink',
        checkedEdges: ['x', 'right']
      },
      {
        name: 'text of the deletion',
        selector: '.account__deletion .account__note',
        captureBox: { x: 64, y: 550, width: 592, height: 36 },
        comparison: 'ink',
        checkedEdges: ['x', 'right'],
        inkWidthTolerance: LONG_LINE_INK_WIDTH_TOLERANCE
      },
      {
        name: 'button « Supprimer mon compte »',
        selector: '.e-btn--danger',
        captureBox: { x: 64, y: 596, width: 592, height: 48 },
        checkedEdges: ['x', 'right'],
        // Linux writes the label 1px left of the capture: 3.9 % of the pixels differ there, 0.7 %
        // on macOS.
        maxDifferingRatio: 0.045
      }
    ]
  },
  {
    // The whole page, delivered with T11a, dated the day the accounts go live where the capture
    // writes 6 décembre 2026 as an example (answer to Q2). Its « Calculer à plusieurs » says what an
    // ended session keeps since CALC-411, which the capture does not.
    name: 'Privacy',
    viewport: { width: 720, height: 1240 },
    open: async page => {
      await page.goto(PRIVACY_PATH);
    },
    maxDifferingRatio: 0.05,
    parts: [
      {
        name: 'back link',
        selector: '.privacy-page__back',
        captureBox: { x: 46, y: 33, width: 173, height: 44 },
        checkedEdges: ['x', 'y'],
        positionTolerance: BACK_LINK_POSITION_TOLERANCE,
        // The arrow stands 2px right of the capture: 3.9 % of the pixels differ on macOS, 8 % on
        // Linux.
        maxDifferingRatio: 0.09
      },
      {
        name: 'date',
        selector: '.privacy-page__date',
        captureBox: { x: 491, y: 47, width: 182, height: 16 },
        comparison: 'ink',
        checkedEdges: ['y', 'right']
      },
      {
        name: 'title',
        selector: '.privacy-page__title',
        captureBox: { x: 48, y: 104, width: 624, height: 38 },
        comparison: 'ink',
        checkedEdges: ['x', 'y', 'right', 'bottom']
      },
      ...PRIVACY_SECTION_TOPS.flatMap(
        ({ title, text, textHeight, addedTextHeight = 0, movedDownBy }, index) => [
          {
            name: `title of section ${index + 1}`,
            selector: `.privacy-page__section h2 >> nth=${index}`,
            captureBox: { x: 48, y: title, width: 624, height: 24 },
            movedDownBy,
            comparison: 'ink' as const,
            checkedEdges: ['x', 'y', 'right'] as const,
            // Linux writes some titles 4px wider than the capture.
            inkWidthTolerance: LONG_LINE_INK_WIDTH_TOLERANCE
          },
          {
            name: `text of section ${index + 1}`,
            selector: `.privacy-page__section p >> nth=${index}`,
            captureBox: { x: 48, y: text, width: 624, height: textHeight + addedTextHeight },
            movedDownBy,
            comparison: addedTextHeight > 0 ? ('place' as const) : ('ink' as const),
            checkedEdges: ['x', 'y', 'right', 'bottom'] as const,
            inkWidthTolerance: PARAGRAPH_INK_WIDTH_TOLERANCE
          }
        ]
      ),
      {
        name: 'link to the source code',
        selector: '.footer__link',
        captureBox: { x: 38, y: 1165, width: 203, height: 44 },
        checkedEdges: ['x', 'y'],
        // The GitHub logo takes icon-md, 20px for the 18px of the mockup, which moves the text
        // 2px right of the capture: 4.3 % of the pixels differ on macOS, 9.1 % on Linux.
        positionTolerance: 2,
        maxDifferingRatio: 0.1
      }
    ]
  }
];

for (const capture of ACCOUNT_CAPTURES) {
  const state = capture.state ? `, ${capture.state}` : '';

  test.describe(`against the ${capture.name} capture${state}, at ${capture.viewport.width}x${capture.viewport.height}`, () => {
    test.use({ viewport: capture.viewport });

    // Opens the screen as on the capture, its fonts loaded and the mouse away from its buttons.
    const openAsCaptured = async (page: Page) => {
      await capture.open(page);
      await page.mouse.move(0, 0);
      await page.evaluate(() => document.fonts.ready);
    };

    test('places each part as the capture does', async ({ page }) => {
      await openAsCaptured(page);
      await checkPartPlaces({ page, parts: capture.parts });
    });

    test('draws each part as the capture does, its text included', async ({ page }) => {
      await openAsCaptured(page);
      await compareParts({
        page,
        captureName: capture.name,
        parts: capture.parts,
        maxDifferingRatio: capture.maxDifferingRatio
      });
    });
  });
}
