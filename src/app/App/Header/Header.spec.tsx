import { act, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';

import { sessionChecked } from '../../../features/account/accountSlice';
import { TEST_USER } from '../../../features/account/testUtils';
import { setupStore } from '../../store';
import { Header } from './Header';

/** Renders the header with a store of its own. */
const renderHeader = (store = setupStore()) => ({
  store,
  ...render(
    <Provider store={store}>
      <Header />
    </Provider>
  )
});

describe('Header', () => {
  it('is the banner of the page', () => {
    renderHeader();

    expect(screen.getByRole('banner')).toBeInTheDocument();
  });

  it('shows the heading of the page, Calculatrice, as the label of the logo', () => {
    renderHeader();
    const heading = screen.getByRole('heading', { level: 1, name: 'Calculatrice' });

    expect(screen.getByRole('banner')).toContainElement(heading);
    expect(heading).not.toHaveClass('visually-hidden');
  });

  it('shows the sign of the logo before the heading, hidden from screen readers', () => {
    const { container } = renderHeader();
    const heading = screen.getByRole('heading', { level: 1 });
    const sign = container.querySelector('.e-logo-mark');

    expect(heading.parentElement).toHaveClass('e-brand');
    expect(heading.previousElementSibling).toBe(sign);
    expect(sign).toHaveAttribute('aria-hidden', 'true');
    expect(heading).toHaveAccessibleName('Calculatrice');
  });

  it('holds the sign-in, the shortcuts, the settings and the history in its tools, and no feature not delivered yet', () => {
    renderHeader();
    const tools = screen.getByRole('navigation', { name: 'Outils' });
    const buttons = [
      screen.getByRole('button', { name: 'Se connecter' }),
      screen.getByRole('button', { name: 'Raccourcis clavier' }),
      screen.getByRole('button', { name: 'Réglages' }),
      screen.getByRole('button', { name: 'Historique' })
    ];

    expect(screen.getAllByRole('button')).toEqual(buttons);

    for (const button of buttons) {
      expect(tools).toContainElement(button);
    }

    expect(screen.queryAllByRole('link')).toEqual([]);
  });

  it('shows the state of the connection after the heading and before the tools', () => {
    render(
      <Provider store={setupStore()}>
        <Header status={<span className="e-pill e-pill--offline">Hors ligne</span>} />
      </Provider>
    );
    const status = screen.getByText('Hors ligne');
    const heading = screen.getByRole('heading', { level: 1 });
    const tools = screen.getByRole('navigation', { name: 'Outils' });

    expect(heading.compareDocumentPosition(status)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(status.compareDocumentPosition(tools)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('shows no state of the connection without one', () => {
    const { container } = renderHeader();

    expect(container.querySelector('.e-pill')).toBeNull();
  });

  it('puts the tools it is given after « Se connecter » and before the shortcuts', () => {
    render(
      <Provider store={setupStore()}>
        <Header tools={<button type="button">Calculer à plusieurs</button>} />
      </Provider>
    );

    expect(
      screen.getAllByRole('button').map(button => button.textContent || button.ariaLabel)
    ).toEqual([
      'Se connecter',
      'Calculer à plusieurs',
      'Raccourcis clavier',
      'Réglages',
      'Historique'
    ]);
  });

  it('is crowded only in a shared session, whose header leaves « Réglages » on a phone', () => {
    const { rerender } = renderHeader();

    expect(screen.getByRole('banner')).not.toHaveClass('header--crowded');

    rerender(
      <Provider store={setupStore()}>
        <Header hidesSettingsOnPhone />
      </Provider>
    );

    expect(screen.getByRole('banner')).toHaveClass('header', 'header--crowded');
  });

  it('ends its tools with the avatar once signed in, as the MainSignedIn mockup', async () => {
    const { store } = renderHeader();

    act(() => {
      store.dispatch(sessionChecked(TEST_USER));
    });

    const avatar = await screen.findByRole('button', { name: "Compte d'Adam Issoufi" });

    expect(screen.getAllByRole('button')).toEqual([
      screen.getByRole('button', { name: 'Raccourcis clavier' }),
      screen.getByRole('button', { name: 'Réglages' }),
      screen.getByRole('button', { name: 'Historique' }),
      avatar
    ]);
  });
});
