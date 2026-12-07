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
   * The keypad, which the card keeps clear of where it sits under the screen; beside the screen,
   * as in landscape, or missing, the card ends with the screen at most.
   */
  keys?: VerticalSpan | null;
  /** Height of the card. */
  cardHeight: number;
  /**
   * Room kept between the card and the header above it, and the keys under it, `space-2`; 0 when
   * it is not a number.
   */
  gap: number;
}

/** Tells whether a box has a finite top and bottom. */
const isMeasured = ({ top, bottom }: VerticalSpan): boolean =>
  Number.isFinite(top) && Number.isFinite(bottom);

/** Tells whether the keypad sits under the screen, as in portrait, rather than beside it. */
const isUnderScreen = ({ keys, screen }: { keys: VerticalSpan; screen: VerticalSpan }): boolean =>
  isMeasured(keys) && keys.top >= screen.bottom;

/**
 * Gives where the card of a shared calculation lies over the screen of the calculator (answer to
 * Q56): at the top of the screen, at least `space-2` under the header. A card higher than the room
 * down to the keys, `space-2` above them, or down to the bottom of the screen where the keys sit
 * beside it, rises over the header rather than covering the keys, and then starts at the top of
 * the header: it covers the logo whole rather than cutting it, and its top edge passes above the
 * tools of the header. On a window too low even for that, it covers the top of the keys (journal
 * J139).
 *
 * @param params - The boxes of the screen, the header and the keys, the height of the card and the
 *   gap.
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
 */
export const getOverlayTop = ({
  screen,
  header,
  keys,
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
  const lowestBottom =
    keys && isUnderScreen({ keys, screen })
      ? Math.max(screen.bottom, keys.top - room)
      : screen.bottom;
  const fittingTop = Math.min(preferredTop, lowestBottom - cardHeight);
  const isOverHeader = fittingTop < header.bottom;

  return isOverHeader ? header.top : fittingTop;
};
