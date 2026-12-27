import { setLanguage } from '../../../language/language';
import { BACKSPACE_ICON_PATH, COMMAND_ICON_PATH } from './constants';
import type { ShortcutId, ShortcutJoiner } from './types';
import { getJoinerText, getShortcutRows } from './utils';

/** Gives the row of a shortcut. */
const findRow = (rows: ReturnType<typeof getShortcutRows>, id: ShortcutId) =>
  rows.find(row => row.id === id);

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
    expect(findRow(getShortcutRows(false), 'copy')).toEqual({
      id: 'copy',
      action: 'Copier le résultat',
      keys: [{ label: 'Ctrl' }, { label: 'C' }],
      joiner: 'combination'
    });
  });

  it('copies with ⌘ + C on a Mac, drawn with the icon command', () => {
    expect(findRow(getShortcutRows(true), 'copy')).toEqual({
      id: 'copy',
      action: 'Copier le résultat',
      keys: [{ label: 'Commande', iconPath: COMMAND_ICON_PATH }, { label: 'C' }],
      joiner: 'combination'
    });
  });

  it('keeps every other row the same on a Mac', () => {
    const others = (isApple: boolean) => getShortcutRows(isApple).filter(row => row.id !== 'copy');

    expect(others(true)).toEqual(others(false));
  });

  it('draws Retour arrière with the icon delete, next to Échap', () => {
    expect(findRow(getShortcutRows(), 'clear')?.keys).toEqual([
      { label: 'Échap' },
      { label: 'Retour arrière', iconPath: BACKSPACE_ICON_PATH }
    ]);
  });

  it('keeps the order and the joiners in English, and puts the decimal point first', () => {
    const french = getShortcutRows();
    setLanguage({ language: 'en' });
    const english = getShortcutRows();

    expect(english.map(({ id, joiner }) => ({ id, joiner }))).toEqual(
      french.map(({ id, joiner }) => ({ id, joiner }))
    );
    expect(findRow(french, 'decimalMark')?.keys).toEqual([{ label: ',' }, { label: '.' }]);
    expect(findRow(english, 'decimalMark')?.keys).toEqual([{ label: '.' }, { label: ',' }]);
  });

  it.each([undefined, null, 'MacIntel', 1, {}])('reads %j as no Mac', isApple => {
    expect(getShortcutRows(isApple as unknown as boolean)).toEqual(getShortcutRows(false));
  });
});

describe('getJoinerText', () => {
  it('joins the keys that do the same with « ou », or in English', () => {
    expect(getJoinerText('or')).toBe('ou');

    setLanguage({ language: 'en' });

    expect(getJoinerText('or')).toBe('or');
  });

  it('joins the keys held together with a plus sign in every language', () => {
    expect(getJoinerText('combination')).toBe('+');
  });

  it.each(['list', undefined, null, 'and', ''])('writes nothing for %j', joiner => {
    expect(getJoinerText(joiner as unknown as ShortcutJoiner)).toBe('');
  });
});
