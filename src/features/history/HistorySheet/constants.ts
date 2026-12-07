import { HISTORY_LIST_SELECTOR } from '../constants';

/**
 * Share of the height of the sheet that a downward drag must reach to close it, rather than let
 * it slide back (journal J71).
 */
export const SHEET_CLOSING_SHARE = 0.25;

/** Elements of the sheet where a drag scrolls or presses rather than moving the sheet. */
export const SHEET_UNDRAGGABLE_SELECTOR = `button, input, a, ${HISTORY_LIST_SELECTOR}`;

/** Class of the sheet while it follows a drag, without its transition. */
export const SHEET_DRAGGING_CLASS = 'is-dragging';

/**
 * Button that takes the focus when the sheet opens, unless on the field of a note: « Fermer », the
 * least destructive, rather than « Tout effacer », the first one (journal J86).
 */
export const SHEET_INITIAL_FOCUS_SELECTOR = '.history__close';
