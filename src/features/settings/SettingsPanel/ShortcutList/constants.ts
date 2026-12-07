import type { ShortcutJoiner, ShortcutKey, ShortcutRow } from './types';

/** Texts between two keys, by joiner: « ou », « + », or nothing but the gap. */
export const JOINER_TEXTS: Readonly<Record<ShortcutJoiner, string>> = Object.freeze({
  or: 'ou',
  combination: '+',
  list: ''
});

/**
 * `delete`: Retour arrière, which none of the fonts draws as ⌫ (`Kbd` guideline, Q26), as the
 * Settings mockup writes it.
 */
export const BACKSPACE_ICON_PATH =
  'M10 5a2 2 0 0 0-1.344.519l-6.328 5.74a1 1 0 0 0 0 1.481l6.328 5.741A2 2 0 0 0 10 19h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zM12 9l6 6M18 9l-6 6';

/** `command`: the Command key of a Mac, which none of the fonts draws as ⌘ (`Kbd` guideline). */
export const COMMAND_ICON_PATH =
  'M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3';

/** Ctrl, the command key of the copy everywhere but on a Mac. */
const CONTROL_KEY: ShortcutKey = Object.freeze({ label: 'Ctrl' });

/** ⌘, the command key of the copy on a Mac (J15), drawn with its icon. */
const COMMAND_KEY: ShortcutKey = Object.freeze({ label: 'Commande', iconPath: COMMAND_ICON_PATH });

/** Action of the row of the copy, whose command key depends on the platform. */
export const COPY_ACTION = 'Copier le résultat';

/**
 * The rows of the list, in the order of the Settings mockup, with Retour arrière in « C puis AC »
 * (Q13); the row of the copy takes the command key of the platform (see {@link getShortcutRows}).
 */
export const SHORTCUT_ROWS: readonly ShortcutRow[] = Object.freeze([
  { action: 'Chiffres', keys: [{ label: '0 à 9' }] },
  { action: 'Virgule', keys: [{ label: ',' }, { label: '.' }], joiner: 'or' },
  {
    action: 'Opérateurs',
    keys: [{ label: '+' }, { label: '−' }, { label: '*' }, { label: '/' }],
    joiner: 'list'
  },
  { action: 'Résultat', keys: [{ label: 'Entrée' }, { label: '=' }], joiner: 'or' },
  {
    action: 'C puis AC',
    keys: [{ label: 'Échap' }, { label: 'Retour arrière', iconPath: BACKSPACE_ICON_PATH }],
    joiner: 'or'
  },
  { action: 'Pourcentage', keys: [{ label: '%' }] },
  { action: 'Ouvrir l’historique', keys: [{ label: 'H' }] },
  { action: COPY_ACTION, keys: [CONTROL_KEY, { label: 'C' }], joiner: 'combination' },
  { action: 'Afficher les raccourcis', keys: [{ label: '?' }] }
]);

/** The keys of the copy on a Mac: ⌘ and C. */
export const APPLE_COPY_KEYS: readonly ShortcutKey[] = Object.freeze([COMMAND_KEY, { label: 'C' }]);
