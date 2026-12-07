import { expect, type Locator, type Page } from '@playwright/test';
import {
  BP_COMPACT,
  BP_TALL,
  BP_TALL_PHONE,
  HISTORY_STORAGE_KEY,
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
