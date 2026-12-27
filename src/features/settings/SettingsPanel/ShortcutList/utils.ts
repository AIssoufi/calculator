import { chooseTexts } from '../../../language/language';
import { BACKSPACE_ICON_PATH, COMMAND_ICON_PATH, CONTROL_KEY_NAME } from './constants';
import { SHORTCUT_LIST_TEXTS } from './texts';
import type { ShortcutJoiner, ShortcutKey, ShortcutRow } from './types';

/**
 * Gives the rows of the list of the shortcuts for a platform, in the language of the page: the copy
 * reads Ctrl + C, or ⌘ + C on a Mac (`Kbd` guideline).
 *
 * @param isApple - Whether the command key of the platform is ⌘. @default false
 * @returns The rows, in the order of the Settings mockup, with Retour arrière in « C puis AC ».
 * @example getShortcutRows(true).at(-2)?.keys[0].label // 'Commande'
 */
export const getShortcutRows = (isApple = false): readonly ShortcutRow[] => {
  const { actions, keys } = chooseTexts(SHORTCUT_LIST_TEXTS);
  const copyKey: ShortcutKey =
    isApple === true
      ? { label: keys.command, iconPath: COMMAND_ICON_PATH }
      : { label: CONTROL_KEY_NAME };

  return [
    { id: 'digits', action: actions.digits, keys: [{ label: keys.digits }] },
    {
      id: 'decimalMark',
      action: actions.decimalMark,
      keys: keys.decimalMarks.map(label => ({ label })),
      joiner: 'or'
    },
    {
      id: 'operators',
      action: actions.operators,
      keys: [{ label: '+' }, { label: '−' }, { label: '*' }, { label: '/' }],
      joiner: 'list'
    },
    {
      id: 'result',
      action: actions.result,
      keys: [{ label: keys.enter }, { label: '=' }],
      joiner: 'or'
    },
    {
      id: 'clear',
      action: actions.clear,
      keys: [{ label: keys.escape }, { label: keys.backspace, iconPath: BACKSPACE_ICON_PATH }],
      joiner: 'or'
    },
    { id: 'percent', action: actions.percent, keys: [{ label: '%' }] },
    { id: 'history', action: actions.history, keys: [{ label: 'H' }] },
    { id: 'copy', action: actions.copy, keys: [copyKey, { label: 'C' }], joiner: 'combination' },
    { id: 'shortcuts', action: actions.shortcuts, keys: [{ label: '?' }] }
  ];
};

/**
 * Gives the text between two keys of a shortcut, in the language of the page: « ou », « + », or
 * nothing but the gap.
 *
 * @param joiner - How the keys follow each other. @default 'list'
 * @returns The text, empty for a list and for an unknown joiner.
 */
export const getJoinerText = (joiner: ShortcutJoiner = 'list'): string => {
  switch (joiner) {
    case 'or':
      return chooseTexts(SHORTCUT_LIST_TEXTS).or;
    case 'combination':
      return '+';
    default:
      return '';
  }
};
