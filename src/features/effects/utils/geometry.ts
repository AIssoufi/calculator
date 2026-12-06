import type { EffectTokens, Point, Rect } from '../types';

/** What {@link getLineUnderScreen} and {@link getShardsOrigin} need. */
interface PlaceParams {
  /** Box of the element they start from. */
  rect: Rect;
  /** Values of the effect tokens. */
  tokens: EffectTokens;
}

/**
 * Gives the box of an element in the viewport, the frame of the canvases of the effects.
 *
 * @param element - Element of the page.
 * @returns Its box, in CSS pixels.
 */
export const getRect = (element: Element): Rect => {
  const { x, y, width, height } = element.getBoundingClientRect();

  return { x, y, width, height };
};

/**
 * Gives the center of a box: where the effects of a key start.
 *
 * @param rect - The box.
 * @returns Its center.
 */
export const getCenter = ({ x, y, width, height }: Rect): Point => ({
  x: x + width / 2,
  y: y + height / 2
});

/**
 * Gives the line that `=` clears: just under the screen, at the joint with the keys, and wider than
 * the screen on both sides. The mockup puts it 8px under the screen and 30px out on each side,
 * rounded to `space-2` and `space-8` (journal J51).
 *
 * @returns The line, a box without height.
 */
export const getLineUnderScreen = ({ rect, tokens }: PlaceParams): Rect => {
  const { smallGap, largeGap } = tokens.sizes;

  return {
    x: rect.x - largeGap,
    y: rect.y + rect.height + smallGap,
    width: rect.width + 2 * largeGap,
    height: 0
  };
};

/**
 * Gives where the shards of an error leave the result: toward its right end, at mid-height. The
 * mockup puts them 60px from the right edge, rounded to `space-16` (journal J51).
 *
 * @returns The point the shards leave from.
 */
export const getShardsOrigin = ({ rect, tokens }: PlaceParams): Point => ({
  x: rect.x + rect.width - tokens.sizes.resultMargin,
  y: rect.y + rect.height / 2
});

/**
 * Gives the CSS font that an element shows its text in, from its computed style, so that a
 * dissolving result keeps its size, which steps down with its length.
 *
 * @param element - Element of the text.
 * @returns The font, such as `normal 500 64px "Chakra Petch", sans-serif`.
 */
export const getFont = (element: Element): string => {
  const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(element);

  return [fontStyle, fontWeight, fontSize, fontFamily].filter(Boolean).join(' ');
};

/** What {@link getResultArea} needs. */
interface GetResultAreaParams {
  /** Box of the screen. */
  screen: Rect;
  /** Box of the result, inside the screen. */
  result: Rect;
}

/**
 * Gives the area of the result that the sweep of `=` keeps clear: the whole width of the screen,
 * from the top of the result to the bottom of the screen. The box of the result itself is not
 * enough: the listener measures it before React shows the new result, which may be wider.
 *
 * @returns The area, without negative height.
 */
export const getResultArea = ({ screen, result }: GetResultAreaParams): Rect => ({
  x: screen.x,
  y: result.y,
  width: screen.width,
  height: Math.max(0, screen.y + screen.height - result.y)
});
