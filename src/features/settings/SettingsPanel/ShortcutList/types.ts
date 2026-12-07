/** A key of the physical keyboard, as the list of the shortcuts shows it (`Kbd` guideline). */
export interface ShortcutKey {
  /** Text of the key, or the name of the key that an icon draws, for assistive technologies. */
  label: string;
  /** Outline of the Lucide icon that draws the key instead of its text; none for a text. */
  iconPath?: string;
}

/** How the keys of a shortcut follow each other: alternatives, a combination, or a list. */
export type ShortcutJoiner = 'or' | 'combination' | 'list';

/** A row of the list: what the shortcut does, and its keys. */
export interface ShortcutRow {
  /** What the shortcut does, as the Settings mockup writes it. */
  action: string;
  /** Its keys, in order. */
  keys: readonly ShortcutKey[];
  /** How its keys follow each other. @default 'list' */
  joiner?: ShortcutJoiner;
}
