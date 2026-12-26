import { screen, within } from '@testing-library/react';
import { useLayoutEffect } from 'react';
import { useStore } from 'react-redux';

import { renderWithStore } from '../../../app/testUtils';
import type { RootState } from '../../../app/types';
import { selectDisplayValue, selectExpression } from '../../calculator/calculatorSlice';
import { KeyPad } from '../../calculator/Calculator/KeyPad';
import { NUMBER_FORMAT } from '../../calculator/texts';
import { formatTerms } from '../../calculator/expression';
import { selectShownEntries } from '../../history/historySlice';
import { selectShownToast } from '../../toast/toastSlice';
import { SharedCard } from './SharedCard';

const THOUSANDS_SEPARATOR = NUMBER_FORMAT.thousandsSeparator;

/** The address of the Share mockup. */
const VAT_ADDRESS = '/?c=1250x12%25&n=TVA+facture+Dupont';

/** Expression of the calculation of the Share mockup, as the screen and the card write it. */
const VAT_EXPRESSION = `1${THOUSANDS_SEPARATOR}250 × 12 % =`;

/** Opens the page at an address, then renders the card above the keys of the calculator. */
const renderAt = (address: string) => {
  window.history.replaceState(null, '', address);

  return renderWithStore({
    ui: (
      <>
        <SharedCard />
        <KeyPad />
      </>
    )
  });
};

describe('SharedCard', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('shows the shared calculation in a section named « Calcul partagé », with its note', () => {
    renderAt(VAT_ADDRESS);
    const card = screen.getByRole('region', { name: 'Calcul partagé' });

    expect(card.tagName).toBe('SECTION');
    expect(card).not.toHaveAttribute('role', 'status');
    expect(within(card).getByText('Calcul partagé avec vous')).toBeInTheDocument();
    // textContent keeps the thin space of the thousands, which toHaveTextContent would normalize.
    expect(card.querySelector('.e-shared-card__calculation')?.textContent).toBe(
      `${VAT_EXPRESSION} 150`
    );
    expect(within(card).getByText('TVA facture Dupont')).toBeInTheDocument();
  });

  it('shows the calculation on the screen too, ready to go on', () => {
    const { store } = renderAt(VAT_ADDRESS);

    expect(selectDisplayValue(store.getState())).toBe('150');
    expect(formatTerms(selectExpression(store.getState()).terms)).toBe(VAT_EXPRESSION);
  });

  it('shows the calculation before the first paint, for the card to be placed over it (#462)', () => {
    const onLayout = vi.fn();

    /** Reads the screen in the layout effects of the commit that shows the card, after its own. */
    const LayoutProbe = () => {
      const store = useStore<RootState>();

      useLayoutEffect(() => {
        onLayout(selectDisplayValue(store.getState()));
      }, [store]);

      return null;
    };

    window.history.replaceState(null, '', VAT_ADDRESS);
    renderWithStore({
      ui: (
        <>
          <SharedCard />
          <LayoutProbe />
        </>
      )
    });

    expect(onLayout).toHaveBeenCalledExactlyOnceWith('150');
  });

  it('takes the link out of the address, keeping its other parameters', () => {
    renderAt('/?utm=mail&c=1250x12%25&n=TVA');

    expect(window.location.search).toBe('?utm=mail');
  });

  it('computes the result again, whatever result the link gives', () => {
    const { store } = renderAt('/?c=2x3&r=999');

    expect(screen.getByRole('region', { name: 'Calcul partagé' })).toHaveTextContent('2 × 3 = 6');
    expect(selectDisplayValue(store.getState())).toBe('6');
  });

  it('shows no note when the link has none', () => {
    renderAt('/?c=2x3');
    const card = screen.getByRole('region', { name: 'Calcul partagé' });

    expect(card.querySelector('.e-shared-card__note')).toBeNull();
  });

  it('keeps the calculation and its note with « Garder dans mon historique »', async () => {
    const { store, user } = renderAt(VAT_ADDRESS);

    await user.click(screen.getByRole('button', { name: 'Garder dans mon historique' }));

    expect(selectShownEntries(store.getState())).toEqual([
      expect.objectContaining({
        expression: [
          { type: 'number', value: '1250' },
          { type: 'operator', operator: '*' },
          { type: 'percent', value: '12' }
        ],
        result: '150',
        note: 'TVA facture Dupont'
      })
    ]);
    expect(screen.queryByRole('region', { name: 'Calcul partagé' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Égal' })).toHaveFocus();
  });

  it('closes with « Fermer », adds nothing, and gives the focus to =', async () => {
    const { store, user } = renderAt(VAT_ADDRESS);

    await user.click(screen.getByRole('button', { name: 'Fermer' }));

    expect(screen.queryByRole('region', { name: 'Calcul partagé' })).not.toBeInTheDocument();
    expect(selectShownEntries(store.getState())).toEqual([]);
    expect(selectDisplayValue(store.getState())).toBe('150');
    expect(screen.getByRole('button', { name: 'Égal' })).toHaveFocus();
  });

  it.each([
    ['an empty calculation', '/?c='],
    ['an unknown operator', '/?c=1250*12'],
    ['a division by zero', '/?c=1/0&n=Erreur']
  ])(
    'says « Ce lien de calcul est incomplet » for %s, with an empty calculator',
    (_case, address) => {
      const { store } = renderAt(address);

      expect(screen.queryByRole('region', { name: 'Calcul partagé' })).not.toBeInTheDocument();
      expect(selectShownToast(store.getState())).toMatchObject({
        message: 'Ce lien de calcul est incomplet',
        tone: 'error'
      });
      expect(selectDisplayValue(store.getState())).toBe('0');
      expect(selectExpression(store.getState()).terms).toEqual([]);
      expect(window.location.search).toBe('');
    }
  );
});
