/** What follows the first name of a participant whose cursor stays still (`Presence` guideline). */
export const AWAY_SUFFIX = ' · inactif';

/** Outline of the arrow of a remote cursor, in a box of 20 × 20, as the Collab mockup draws it. */
export const CURSOR_ARROW_PATH = 'M3 2l14 6.5-6 1.8-2.2 6.2z';

/** Box of the drawing of the arrow, 20 × 20, drawn at `icon-md`. */
export const CURSOR_ARROW_VIEW_BOX = '0 0 20 20';

/** Width of the dark outline of the arrow, in units of its box of 20 (Collab mockup). */
export const CURSOR_ARROW_OUTLINE = 1.2;

/** A whole calculator, in percent: a fraction of it times this gives its CSS position. */
export const FULL_PERCENT = 100;

/**
 * Room that the label of a cursor needs on the right of it, in pixels: its place, `space-4`, and
 * its widest size, 128. Always the widest, so that the label keeps its side when « · inactif »
 * joins the first name (decision of #440).
 */
export const FLAG_ROOM_PX = 144;
