/** Key that also activates the focused button or link, which then keeps its native behavior. */
export const ACTIVATION_KEY = 'Enter';

/** Elements that the {@link ACTIVATION_KEY} activates when they have the focus. */
export const ACTIVATABLE_SELECTOR = 'a[href], button';

/** Keys of a key with no keyboard shortcut. */
export const NO_KEYS: readonly string[] = Object.freeze([]);

/**
 * Elements whose typing belongs to them, the search and the notes of the history included: a key
 * typed there presses no shortcut (R9 in `REPONSES.md`).
 */
export const EDITABLE_SELECTOR =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

/**
 * An open dialog, such as the sheet of the history: the page behind it is inert, so no key presses
 * a key of the calculator while it is open, wherever the focus is (`Sheet` guideline).
 */
export const OPEN_DIALOG_SELECTOR = 'dialog[open]';
