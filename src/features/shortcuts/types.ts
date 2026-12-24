/**
 * A shortcut of the whole page, outside the keys of the calculator (Settings mockup): H opens or
 * closes the history, Ctrl C or ⌘C copies the result, and `?` shows the list of the shortcuts.
 */
export type PageShortcut = 'toggleHistory' | 'copyResult' | 'showShortcuts';

/**
 * What is open above the page: nothing, the sheet of the history alone, which H closes, or another
 * dialog or a menu, such as the Share dialog or the account menu, which keeps every key.
 */
export type OpenDialog = 'none' | 'historySheet' | 'other';

/** A key press, as `KeyboardEvent` gives it, with the fields a page shortcut reads. */
export interface ShortcutPress {
  /** Value of `KeyboardEvent.key`, such as `h` or `C`. */
  key: string;
  /** Whether Ctrl is held. @default false */
  ctrlKey?: boolean;
  /** Whether ⌘, or the Windows key, is held. @default false */
  metaKey?: boolean;
  /** Whether Alt, or Option, is held. @default false */
  altKey?: boolean;
  /** Whether Shift is held. @default false */
  shiftKey?: boolean;
  /** Whether the key is held down and the press is an auto-repeat. @default false */
  repeat?: boolean;
  /** Whether an input method is composing a character. @default false */
  isComposing?: boolean;
}
