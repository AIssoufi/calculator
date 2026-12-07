import { APPLE_COPY_KEYS, COPY_ACTION, SHORTCUT_ROWS } from './constants';
import type { ShortcutRow } from './types';

/**
 * Gives the rows of the list of the shortcuts for a platform: the copy reads Ctrl + C, or ⌘ + C on
 * a Mac (J15, `Kbd` guideline).
 *
 * @param isApple - Whether the command key of the platform is ⌘. @default false
 * @returns The rows, in the order of the Settings mockup.
 * @example getShortcutRows(true).at(-2)?.keys[0].label // 'Commande'
 */
export const getShortcutRows = (isApple = false): readonly ShortcutRow[] => {
  if (isApple !== true) {
    return SHORTCUT_ROWS;
  }

  return SHORTCUT_ROWS.map(row =>
    row.action === COPY_ACTION ? { ...row, keys: APPLE_COPY_KEYS } : row
  );
};
