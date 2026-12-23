/** Delay after a press during which a second one may be the end of the same gesture, in ms. */
export const REPEAT_PRESS_DELAY_MS = 500;

/** Farthest that a second press falls from the first one to be at the same place, in pixels. */
export const REPEAT_PRESS_DISTANCE_PX = 24;

/**
 * What a press touches: a button or a link, rather than the icon in it, which may change while its
 * button stays, or the dialog around the press.
 */
export const PRESSED_ELEMENT_SELECTOR = 'button, a, dialog';
