/** The top and the bottom of a box of the page, in CSS pixels from the top of the window. */
export interface VerticalSpan {
  /** Top edge. */
  top: number;
  /** Bottom edge. */
  bottom: number;
}

/** Parameters of {@link getOverlayTop}. */
interface GetOverlayTopParams {
  /** The screen of the calculator, which the card covers. */
  screen: VerticalSpan;
  /** The header of the page, above the screen. */
  header: VerticalSpan;
  /**
   * The keypad, which the card keeps clear of where it sits under the screen; missing, the card
   * ends with the screen at most.
   */
  keys?: VerticalSpan | null;
  /**
   * The expression of the screen, which the card keeps clear of where the keypad sits beside the
   * screen, as in landscape; missing there, the card ends with the screen at most.
   */
  expression?: VerticalSpan | null;
  /** Height of the card. */
  cardHeight: number;
  /**
   * Room kept between the card and the header above it, and the keys or the expression under it,
   * `space-2`; 0 when it is not a number.
   */
  gap: number;
}

/** Tells whether a box has a finite top and bottom. */
const isMeasured = ({ top, bottom }: VerticalSpan): boolean =>
  Number.isFinite(top) && Number.isFinite(bottom);

/** Parameters of {@link getLowestBottom}. */
interface GetLowestBottomParams extends Pick<
  GetOverlayTopParams,
  'screen' | 'keys' | 'expression'
> {
  /** Room kept above the keys or the expression, a finite number. */
  room: number;
}

/**
 * Gives the lowest bottom of a card that covers nothing it must leave clear: `room` above the keys
 * where they sit under the screen, as in portrait, though never above the bottom of the screen;
 * `room` above the expression where they sit beside it, as in landscape; the bottom of the screen
 * when the box it depends on is missing or not measured.
 */
const getLowestBottom = ({ screen, keys, expression, room }: GetLowestBottomParams): number => {
  if (!keys || !isMeasured(keys)) {
    return screen.bottom;
  }

  const isKeypadUnderScreen = keys.top >= screen.bottom;

  if (isKeypadUnderScreen) {
    return Math.max(screen.bottom, keys.top - room);
  }

  return expression && isMeasured(expression) ? expression.top - room : screen.bottom;
};

/**
 * Gives where the card of a shared calculation lies over the screen of the calculator: at the top
 * of the screen, at least `space-2` under the header. A card higher than the room down to the keys,
 * `space-2` above them, or down to the expression of the screen where the keys sit beside it (#462),
 * rises over the header rather than covering them, and then starts at the top of the header: it
 * covers the logo whole rather than cutting it, and its top edge passes above the tools of the
 * header. On a window too low even for that, it covers the top of the keys, or the expression, which
 * it shows itself.
 *
 * @param params - The boxes of the screen, the header, the keys and the expression, the height of
 *   the card and the gap.
 * @returns The top of the card, in CSS pixels from the top of the window, or `null` when the box
 *   of the screen or the header, or the height, is not a number, or the height is negative.
 *
 * @example
 * const header = { top: 8, bottom: 52 };
 * // A laptop window of 1280 × 633: the card would cover the header, so it starts at its top.
 * const keys = { top: 206, bottom: 582 };
 * getOverlayTop({ screen: { top: 68, bottom: 190 }, header, keys, cardHeight: 174, gap: 8 }); // 8
 * // A higher screen: the card at its top.
 * getOverlayTop({ screen: { top: 68, bottom: 400 }, header, cardHeight: 174, gap: 8 }); // 68
 * // A phone in landscape, 844 × 390: the card would cover the expression, beside the keys.
 * getOverlayTop({
 *   screen: { top: 52, bottom: 294 },
 *   header,
 *   keys: { top: 8, bottom: 382 },
 *   expression: { top: 192, bottom: 214 },
 *   cardHeight: 174,
 *   gap: 8
 * }); // 8
 */
export const getOverlayTop = ({
  screen,
  header,
  keys,
  expression,
  cardHeight,
  gap
}: GetOverlayTopParams): number | null => {
  const hasValidSizes =
    isMeasured(screen) && isMeasured(header) && Number.isFinite(cardHeight) && cardHeight >= 0;

  if (!hasValidSizes) {
    return null;
  }

  const room = Number.isFinite(gap) ? gap : 0;
  const preferredTop = Math.max(screen.top, header.bottom + room);
  const lowestBottom = getLowestBottom({ screen, keys, expression, room });
  const fittingTop = Math.min(preferredTop, lowestBottom - cardHeight);
  const isOverHeader = fittingTop < header.bottom;

  return isOverHeader ? header.top : fittingTop;
};
