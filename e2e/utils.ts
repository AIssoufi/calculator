import { expect, type Locator, type Page } from '@playwright/test';
import {
  BP_COMPACT,
  BP_TALL,
  BP_TALL_PHONE,
  HISTORY_STORAGE_KEY,
  SETTINGS_NAME,
  SHARE_DIALOG_NAME,
  VAT_ENTRY
} from './constants';

/** A point of the page, in CSS pixels from its top-left corner. */
export interface Point {
  /** Distance from the left edge. */
  x: number;
  /** Distance from the top edge. */
  y: number;
}

/** A box of the page, from its top-left corner, as `boundingBox` gives it. */
export interface Box extends Point {
  /** Width in CSS pixels. */
  width: number;
  /** Height in CSS pixels. */
  height: number;
}

/** Parameters of {@link overlap}. */
interface OverlapParams {
  /** One box. */
  first: Box;
  /** The other box. */
  second: Box;
}

/**
 * Tells whether two boxes of the page overlap: boxes that only touch do not.
 *
 * @param params - The two boxes.
 * @returns Whether they share an area.
 */
export const overlap = ({ first, second }: OverlapParams): boolean =>
  first.x < second.x + second.width &&
  second.x < first.x + first.width &&
  first.y < second.y + second.height &&
  second.y < first.y + first.height;

/**
 * Gives the box of a locator, which must be rendered: the test fails when it is not.
 *
 * @param locator - The element to measure.
 * @returns Its box on the page.
 */
export const getBox = async (locator: Locator): Promise<Box> => {
  const box = await locator.boundingBox();

  expect(box, 'the box of the element').not.toBeNull();

  return box as Box;
};

/** Parameters of {@link readImageSize}. */
interface ReadImageSizeParams {
  /** The page of the test, which decodes the image. */
  page: Page;
  /** URL of the image, absolute or relative to the page. */
  url: string;
}

/**
 * Decodes an image in the page and gives its size as a manifest or a `sizes` attribute writes it,
 * so that a test compares it with the size that a file declares. An image that does not decode
 * fails the test.
 *
 * @param params - The page and the image.
 * @returns The width and the height of the image, in pixels, such as `1200x630`.
 */
export const readImageSize = ({ page, url }: ReadImageSizeParams): Promise<string> =>
  page.evaluate(async imageUrl => {
    const image = new Image();

    image.src = imageUrl;
    await image.decode();

    return `${image.naturalWidth}x${image.naturalHeight}`;
  }, url);

/** Parameters of {@link readTokenColor}. */
interface ReadTokenColorParams {
  /** The page whose tokens are read. */
  page: Page;
  /** Name of the custom property of the color token, such as `--bg-300`. */
  token: string;
}

/**
 * Gives the computed color of a color token, as the browser writes the background or the color of
 * an element, such as `rgb(26, 30, 58)`, so that a test follows the tokens if they change.
 *
 * @param params - The page and the token.
 * @returns The color of the token, as `getComputedStyle` gives it.
 */
export const readTokenColor = ({ page, token }: ReadTokenColorParams): Promise<string> =>
  page.evaluate(name => {
    const probe = document.createElement('div');

    probe.style.backgroundColor = `var(${name})`;
    document.body.append(probe);

    const color = getComputedStyle(probe).backgroundColor;

    probe.remove();

    return color;
  }, token);

/**
 * Tells whether a window shows the chip « Ajouter une note » under the result, where the screen
 * holds it without pushing the keys (question Q51): a phone in portrait at least `bp-tall-phone`
 * high, and a wider window at least `bp-tall` high. Landscape is lower than `bp-tall-phone`.
 *
 * @param viewport - Size of the window, in CSS pixels.
 * @returns Whether the screen shows the chip after `=`.
 */
export const holdsChip = ({ width, height }: { width: number; height: number }): boolean => {
  const isTooLow = height < BP_TALL_PHONE;
  const isTightenedWindow = width > BP_COMPACT && height < BP_TALL;

  return !isTooLow && !isTightenedWindow;
};

/** Puts the calculation of the Share mockup in the history, before the page loads, once. */
export const seedHistory = async (page: Page) => {
  await page.addInitScript(
    ({ key, entry }) => {
      if (window.localStorage.getItem(key) === null) {
        window.localStorage.setItem(key, JSON.stringify({ version: 1, entries: [entry] }));
      }
    },
    { key: HISTORY_STORAGE_KEY, entry: VAT_ENTRY }
  );
};

/** Gives the browser a share menu that records what it receives, as a phone has. */
export const stubSystemShare = async (page: Page) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data: ShareData) => {
        (window as unknown as { sharedData: ShareData[] }).sharedData ??= [];
        (window as unknown as { sharedData: ShareData[] }).sharedData.push(data);
      }
    });
  });
};

/**
 * Opens the page with the calculation of the Share mockup in its history, then the row actions of
 * that calculation: in the panel of a desktop, or in the sheet that « Historique » opens.
 */
export const openRowActions = async (page: Page) => {
  await seedHistory(page);
  await page.goto('/');

  const historyButton = page.getByRole('button', { name: 'Historique' });

  await expect(historyButton).toBeVisible();

  // The panel of a desktop is open from the start, and its button pressed; elsewhere, it opens
  // the sheet.
  if ((await historyButton.getAttribute('aria-pressed')) !== 'true') {
    await historyButton.click();
  }

  await page.locator('.history-row__summary').first().click();

  return page.getByRole('button', { name: 'Partager le calcul' });
};

/** Opens the Share dialog from the row of the calculation of the Share mockup. */
export const openShareDialog = async (page: Page) => {
  const shareButton = await openRowActions(page);

  await shareButton.click();

  const dialog = page.getByRole('dialog', { name: SHARE_DIALOG_NAME });

  await expect(dialog).toBeVisible();

  return { dialog, shareButton };
};

/**
 * Waits until the Settings panel shows and has risen, so that its boxes stay put: a sheet rises
 * from the bottom of the window in dur-panel.
 *
 * @returns The panel.
 */
export const waitForSettingsPanel = async (page: Page) => {
  const dialog = page.getByRole('dialog', { name: SETTINGS_NAME });

  await expect(dialog).toBeVisible();
  await dialog.evaluate(element =>
    Promise.all(element.getAnimations().map(animation => animation.finished))
  );

  return dialog;
};

/**
 * Opens the Settings panel from « Réglages » once the page has loaded, and waits until it has
 * risen, so that its boxes stay put.
 */
export const openSettingsPanel = async (page: Page) => {
  const settingsButton = page.getByRole('button', { name: SETTINGS_NAME });

  await settingsButton.click();
  const dialog = await waitForSettingsPanel(page);

  return { dialog, settingsButton };
};

// Channels of a pixel in the data of a canvas (red, green, blue and alpha), and the alpha one.
const RGBA_CHANNEL_COUNT = 4;
const ALPHA_CHANNEL = 3;

/** Parts of the page that a test watches on a canvas, each `null` when it is missing. */
export interface WatchedAreas {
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
export type DrawnAlphas = Record<keyof WatchedAreas | 'anywhere', number>;

/**
 * Watches a canvas frame after frame for a time, and gives the highest alpha it drew over each
 * area and anywhere: -1 for an area missing from the page, or for a canvas missing.
 */
export const watchCanvas = ({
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
