import { expect, type Locator, type Page } from '@playwright/test';
import { BP_COMPACT, BP_TALL, BP_TALL_PHONE } from './constants';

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
