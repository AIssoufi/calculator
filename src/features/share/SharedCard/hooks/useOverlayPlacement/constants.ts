/**
 * Custom property of the card that the styles read as its `top`, where they lay the card over the
 * screen of the calculator: its distance from the top of the main landmark, in CSS pixels.
 */
export const CARD_TOP_PROPERTY = '--shared-card-top';

/**
 * The token of the room kept between the card and the header above it, and the keys under it,
 * `space-2`.
 */
export const CARD_GAP_PROPERTY = '--space-2';

/**
 * The position that the styles give the card where it lies over the screen rather than above the
 * body (answer to Q56).
 */
export const OVERLAY_POSITION = 'absolute';

/** The header of the page, whose top the card never rises above. */
export const PAGE_HEADER_SELECTOR = '.app > .header';

/**
 * Attribute that the hook sets on the card while it rises over the header of the page, so that
 * the styles give the tools of the header the background of the page wider than `bp-wide` (journal
 * J139), and hide them elsewhere, where they would cover its title (#447).
 */
export const OVER_HEADER_ATTRIBUTE = 'data-over-header';
