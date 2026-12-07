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

/** Values of `KeyboardEvent.key` that open or close the history: H, with Caps Lock or Shift too. */
export const HISTORY_SHORTCUT_KEYS: readonly string[] = Object.freeze(['h', 'H']);

/**
 * Values of `KeyboardEvent.key` that copy the result with the command key of the platform: Ctrl C,
 * or ⌘C on a Mac (M10, journal J15), Caps Lock included.
 */
export const COPY_SHORTCUT_KEYS: readonly string[] = Object.freeze(['c', 'C']);

/**
 * Values of `KeyboardEvent.key` that open the Settings panel on the list of the shortcuts: `?`,
 * which most layouts type with Shift.
 */
export const SHORTCUTS_LIST_KEYS: readonly string[] = Object.freeze(['?']);

/**
 * Platforms whose command key is ⌘ rather than Ctrl, as `navigator.platform` names them: macOS,
 * and iPadOS, which calls itself `MacIntel`, with a keyboard.
 */
export const APPLE_PLATFORM_PATTERN = /^(Mac|iPhone|iPad|iPod)/;
