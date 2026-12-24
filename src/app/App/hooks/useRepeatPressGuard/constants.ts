// This module and the guard import nothing that the first page loads: the build would move what they
// share with it into one more script of the first page, which has a budget.

/** Delay after a press during which a second one may be the end of the same gesture, in ms. */
export const REPEAT_PRESS_DELAY_MS = 500;

/** Farthest that a second press falls from the first one to be at the same place, in pixels. */
export const REPEAT_PRESS_DISTANCE_PX = 24;

/**
 * What a press touches: a button or a link, rather than the icon in it, which may change while its
 * button stays, or the dialog around the press.
 */
export const PRESSED_ELEMENT_SELECTOR = 'button, a, dialog';

/** `button` of an event of the main button of a mouse, of a finger or of the tip of a pen. */
export const MAIN_BUTTON = 0;

/**
 * `detail` of the click of the keyboard or of a screen reader, where a pointer counts its clicks from
 * 1: the `KEYBOARD_CLICK_DETAIL` of the calculator, which this chunk cannot share.
 */
export const NO_CLICK_COUNT = 0;

/** Events of a press after its `pointerdown`, all stopped when the press is ignored. */
export const PRESS_EVENTS = ['mousedown', 'mouseup', 'click', 'dblclick'] as const;

/**
 * Attribute of the root element from an ignored press to the next input. The browser applies
 * `:active` to what an ignored press touches all the same: the styles of a pressed key leave it out
 * with `:where(:root:not([data-press-ignored]))`.
 */
export const IGNORED_PRESS_ATTRIBUTE = 'data-press-ignored';
