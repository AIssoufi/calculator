/**
 * Share of the height of a sheet that a downward drag must reach to close it, rather than let it
 * slide back (journal J71).
 */
export const SHEET_CLOSING_SHARE = 0.25;

/** Controls of a sheet, where a press presses or types rather than moving the sheet. */
export const SHEET_CONTROL_SELECTOR = 'button, input, a';

/** Class of a sheet while it follows a drag, without its transition. */
export const SHEET_DRAGGING_CLASS = 'is-dragging';
