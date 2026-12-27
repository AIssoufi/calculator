import { render, screen, within } from '@testing-library/react';
import { createRef } from 'react';

import { ENGLISH_TRANSLATIONS } from '../../../../app/english';
import { setLanguage } from '../../../language/language';
import { ShortcutList } from './ShortcutList';

/** Gives each row of the list as its action and the text of its keys, joiners included. */
const readRows = () =>
  screen.getAllByRole('term').map(term => ({
    action: term.textContent,
    keys: term.nextElementSibling?.textContent
  }));

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ShortcutList', () => {
  it('names the list by its heading « Raccourcis clavier », whose id is raccourcis', () => {
    render(<ShortcutList />);
    const heading = screen.getByRole('heading', { level: 3, name: 'Raccourcis clavier' });

    expect(heading).toHaveAttribute('id', 'raccourcis');
    expect(heading).toHaveClass('e-caption');
    expect(screen.getByRole('region', { name: 'Raccourcis clavier' })).toContainElement(heading);
  });

  it('lists the shortcuts of the Settings mockup, Retour arrière named', () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('Win32');
    render(<ShortcutList />);

    expect(readRows()).toEqual([
      { action: 'Chiffres', keys: '0 à 9' },
      { action: 'Virgule', keys: ',ou.' },
      { action: 'Opérateurs', keys: '+−*/' },
      { action: 'Résultat', keys: 'Entréeou=' },
      { action: 'C puis AC', keys: 'ÉchapouRetour arrière' },
      { action: 'Pourcentage', keys: '%' },
      { action: 'Ouvrir l’historique', keys: 'H' },
      { action: 'Copier le résultat', keys: 'Ctrl+C' },
      { action: 'Afficher les raccourcis', keys: '?' }
    ]);
  });

  it('lists the shortcuts in English, with the names of the keys', () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('Win32');
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });
    render(<ShortcutList />);

    expect(screen.getByRole('region', { name: 'Keyboard shortcuts' })).toBeInTheDocument();
    expect(readRows()).toEqual([
      { action: 'Digits', keys: '0 to 9' },
      { action: 'Decimal point', keys: '.or,' },
      { action: 'Operators', keys: '+−*/' },
      { action: 'Result', keys: 'Enteror=' },
      { action: 'C then AC', keys: 'EscorBackspace' },
      { action: 'Percent', keys: '%' },
      { action: 'Open the history', keys: 'H' },
      { action: 'Copy the result', keys: 'Ctrl+C' },
      { action: 'Show the shortcuts', keys: '?' }
    ]);
  });

  it('names ⌘ Command in English on a Mac', () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });
    render(<ShortcutList />);

    expect(screen.getAllByRole('definition')[7]).toHaveTextContent('Command+C');
  });

  it('draws each key in a kbd, and Retour arrière with its icon, its name hidden', () => {
    render(<ShortcutList />);
    const keys = within(screen.getAllByRole('definition')[4]).getAllByText(
      (_content, element) => element?.tagName === 'KBD'
    );

    expect(keys.map(key => key.className)).toEqual(['e-kbd', 'e-kbd e-kbd--icon']);
    expect(keys[1].querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(within(keys[1]).getByText('Retour arrière')).toHaveClass('visually-hidden');
  });

  it('copies with ⌘ + C on a Mac, ⌘ drawn with its icon and named Commande', () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
    render(<ShortcutList />);
    const copyKeys = screen.getAllByRole('definition')[7];

    expect(copyKeys).toHaveTextContent('Commande+C');
    expect(copyKeys.querySelector('.e-kbd--icon svg')).toHaveAttribute('aria-hidden', 'true');
    expect(within(copyKeys).getByText('Commande')).toHaveClass('visually-hidden');
  });

  it('copies with Ctrl + C without a platform', () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('');
    render(<ShortcutList />);

    expect(screen.getAllByRole('definition')[7]).toHaveTextContent('Ctrl+C');
  });

  it('gives its heading to the reference of the panel', () => {
    const headingRef = createRef<HTMLHeadingElement>();

    render(<ShortcutList headingRef={headingRef} />);

    expect(headingRef.current).toBe(screen.getByRole('heading', { name: 'Raccourcis clavier' }));
  });
});
