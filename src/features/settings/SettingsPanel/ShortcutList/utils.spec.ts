import { BACKSPACE_ICON_PATH, COMMAND_ICON_PATH } from './constants';
import { getShortcutRows } from './utils';

/** Gives the row of an action. */
const findRow = (rows: ReturnType<typeof getShortcutRows>, action: string) =>
  rows.find(row => row.action === action);

describe('getShortcutRows', () => {
  it('lists the rows of the Settings mockup, in its order', () => {
    expect(getShortcutRows().map(row => row.action)).toEqual([
      'Chiffres',
      'Virgule',
      'Opérateurs',
      'Résultat',
      'C puis AC',
      'Pourcentage',
      'Ouvrir l’historique',
      'Copier le résultat',
      'Afficher les raccourcis'
    ]);
  });

  it('copies with Ctrl + C elsewhere than on a Mac', () => {
    expect(findRow(getShortcutRows(false), 'Copier le résultat')).toEqual({
      action: 'Copier le résultat',
      keys: [{ label: 'Ctrl' }, { label: 'C' }],
      joiner: 'combination'
    });
  });

  it('copies with ⌘ + C on a Mac, drawn with the icon command (J15)', () => {
    expect(findRow(getShortcutRows(true), 'Copier le résultat')).toEqual({
      action: 'Copier le résultat',
      keys: [{ label: 'Commande', iconPath: COMMAND_ICON_PATH }, { label: 'C' }],
      joiner: 'combination'
    });
  });

  it('keeps every other row the same on a Mac', () => {
    const others = (isApple: boolean) =>
      getShortcutRows(isApple).filter(row => row.action !== 'Copier le résultat');

    expect(others(true)).toEqual(others(false));
  });

  it('draws Retour arrière with the icon delete, next to Échap (Q13)', () => {
    expect(findRow(getShortcutRows(), 'C puis AC')?.keys).toEqual([
      { label: 'Échap' },
      { label: 'Retour arrière', iconPath: BACKSPACE_ICON_PATH }
    ]);
  });

  it.each([undefined, null, 'MacIntel', 1, {}])('reads %j as no Mac', isApple => {
    expect(getShortcutRows(isApple as unknown as boolean)).toEqual(getShortcutRows(false));
  });
});
