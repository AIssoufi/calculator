import type { EffectTokens, Point, Rect } from '../types';

/** What the places of the effects need: the box they start from, and the tokens. */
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

/** What {@link getSweepLine} needs. */
interface GetSweepLineParams {
  /** Box of the screen. */
  screen: Rect;
  /** Box of the keypad, or `null` when it is missing from the page. */
  keys: Rect | null;
  /** Values of the effect tokens. */
  tokens: EffectTokens;
}

/** The line that `=` clears, and its direction. */
interface SweepLine {
  /** The line, a box without height when it is horizontal, without width when it is vertical. */
  rect: Rect;
  /** Whether the line is vertical, swept from the top. */
  isVertical: boolean;
}

/**
 * Gives the line that `=` clears along the joint between the screen and the keys (answer to Q41).
 * When the keys stand right of the screen, as in landscape, the joint is vertical: the line runs
 * down the middle of the gap between them, `space-8` beyond the keys at each end, as the
 * horizontal line passes the screen. Otherwise, the line lies under the screen.
 *
 * @returns The line and its direction.
 */
export const getSweepLine = ({ screen, keys, tokens }: GetSweepLineParams): SweepLine => {
  const screenRight = screen.x + screen.width;
  const areKeysBesideScreen = keys !== null && keys.x >= screenRight;

  if (!areKeysBesideScreen) {
    return { rect: getLineUnderScreen({ rect: screen, tokens }), isVertical: false };
  }

  const { largeGap } = tokens.sizes;

  return {
    rect: {
      x: (screenRight + keys.x) / 2,
      y: keys.y - largeGap,
      width: 0,
      height: keys.height + 2 * largeGap
    },
    isVertical: true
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

/**
 * Gives where the Envol trail meets the screen or its result: toward the right end, at mid-height.
 * The mockup puts it 30px from the right edge, rounded to `space-8`, as the line of `=` (J51).
 *
 * @returns The point on the screen side of the trail.
 */
export const getTrailScreenPoint = ({ rect, tokens }: PlaceParams): Point => ({
  x: rect.x + rect.width - tokens.sizes.largeGap,
  y: rect.y + rect.height / 2
});

/**
 * Gives where the Envol trail meets a row of the history: near its top left corner, on its
 * expression. The mockup puts it 30px from both edges, rounded to `space-8` (J51).
 *
 * @returns The point on the history side of the trail.
 */
export const getTrailRowPoint = ({ rect, tokens }: PlaceParams): Point => ({
  x: rect.x + tokens.sizes.largeGap,
  y: rect.y + tokens.sizes.largeGap
});

/** What {@link overlapsVertically} needs. */
interface OverlapsVerticallyParams {
  /** Box of the element. */
  rect: Rect;
  /** Box of the frame that shows part of the page, such as a list that scrolls. */
  frame: Rect;
}

/**
 * Tells whether an element shows at some height of a frame: a box that only touches its top or
 * bottom edge, or has no height, does not.
 *
 * @returns Whether the box and the frame share a band of height.
 */
export const overlapsVertically = ({ rect, frame }: OverlapsVerticallyParams): boolean => {
  const startsAboveFrameBottom = rect.y < frame.y + frame.height;
  const endsBelowFrameTop = rect.y + rect.height > frame.y;

  return rect.height > 0 && startsAboveFrameBottom && endsBelowFrameTop;
};
