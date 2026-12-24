/**
 * Elements whose typing belongs to them, the search and the notes of the history included: a key
 * typed there presses no shortcut.
 */
export const EDITABLE_SELECTOR =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

/**
 * What is open above the page: a dialog, such as the sheet of the history, behind which the page is
 * inert (`Sheet` guideline), or a menu, such as the account menu, which is in the page only while
 * it is open (#458). No key presses a key of the calculator meanwhile, wherever the focus is.
 */
export const OPEN_LAYER_SELECTOR = 'dialog[open], [role="menu"]';

/** Value of `KeyboardEvent.key` that closes what is open on top, or else plays `C`. */
export const ESCAPE_KEY = 'Escape';

/** Values of `KeyboardEvent.key` that open or close the history: H, with Caps Lock or Shift too. */
export const HISTORY_SHORTCUT_KEYS: readonly string[] = Object.freeze(['h', 'H']);

/**
 * Values of `KeyboardEvent.key` that copy the result with the command key of the platform: Ctrl C,
 * or ⌘C on a Mac, Caps Lock included.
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
