import type { TextsByLanguage } from '../../../language/language';
import type { ShortcutId } from './types';

/** Names of the keys that a language writes in its own way, as its keyboards do. */
export interface ShortcutKeyNames {
  /** The digits, from the first to the last. */
  digits: string;
  /** The key that writes the decimal mark of the language, then the other one that types it. */
  decimalMarks: readonly [string, string];
  /** The key that gives the result, besides `=`. */
  enter: string;
  /** The key that clears. */
  escape: string;
  /** The key that clears too, drawn with an icon, for assistive technologies. */
  backspace: string;
  /** The command key of a Mac, drawn with an icon, for assistive technologies. */
  command: string;
}

/** Texts of the list of the keyboard shortcuts, under its heading. */
export interface ShortcutListTexts {
  /** What each shortcut does. */
  actions: Readonly<Record<ShortcutId, string>>;
  /** Names of the keys. */
  keys: ShortcutKeyNames;
  /** Text between two keys that do the same. */
  or: string;
}

/** Texts of the list, as the Settings mockup writes them in French. */
export const SHORTCUT_LIST_TEXTS: TextsByLanguage<ShortcutListTexts> = Object.freeze({
  fr: {
    actions: {
      digits: 'Chiffres',
      decimalMark: 'Virgule',
      operators: 'Opérateurs',
      result: 'Résultat',
      clear: 'C puis AC',
      percent: 'Pourcentage',
      history: 'Ouvrir l’historique',
      copy: 'Copier le résultat',
      shortcuts: 'Afficher les raccourcis'
    },
    keys: {
      digits: '0 à 9',
      decimalMarks: [',', '.'],
      enter: 'Entrée',
      escape: 'Échap',
      backspace: 'Retour arrière',
      command: 'Commande'
    },
    or: 'ou'
  },
  en: {
    actions: {
      digits: 'Digits',
      decimalMark: 'Decimal point',
      operators: 'Operators',
      result: 'Result',
      clear: 'C then AC',
      percent: 'Percent',
      history: 'Open the history',
      copy: 'Copy the result',
      shortcuts: 'Show the shortcuts'
    },
    keys: {
      digits: '0 to 9',
      decimalMarks: ['.', ','],
      enter: 'Enter',
      escape: 'Esc',
      backspace: 'Backspace',
      command: 'Command'
    },
    or: 'or'
  }
});
