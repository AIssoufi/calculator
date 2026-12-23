import { act, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';

import { renderWithStore } from '../../../../app/testUtils';
import { signInOpened } from '../../../account/accountSlice';
import { reportAccountUnavailable } from '../../../account/actions';
import { SessionFrame } from './SessionFrame';

describe('SessionFrame', () => {
  it('shows the logo, which is no heading, the screen and the footer', () => {
    const { container } = renderWithStore({
      ui: (
        <SessionFrame>
          <h1>Écran</h1>
        </SessionFrame>
      )
    });

    expect(screen.getByText('Calculatrice')).toHaveClass('e-logo');
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByRole('main')).toHaveTextContent('Écran');
    expect(
      screen.getByRole('link', { name: 'Présentation du projet (en anglais)' })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Code source' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Par Issoufi Adam' })).toBeInTheDocument();
    expect(container.querySelectorAll('canvas')).toHaveLength(2);
  });

  it('shows the sign of the logo before its name, hidden from screen readers', () => {
    const { container } = renderWithStore({ ui: <SessionFrame /> });
    const name = screen.getByText('Calculatrice');
    const sign = container.querySelector('.e-logo-mark');

    expect(name.parentElement).toHaveClass('e-brand');
    expect(name.previousElementSibling).toBe(sign);
    expect(sign).toHaveAttribute('aria-hidden', 'true');
  });

  it('shows an empty screen without children', () => {
    renderWithStore({ ui: <SessionFrame /> });

    expect(screen.getByRole('main')).toBeEmptyDOMElement();
  });

  it('shows the sign-in dialog while it is open', async () => {
    const { store } = renderWithStore({ ui: <SessionFrame /> });

    expect(screen.queryByRole('dialog')).toBeNull();

    act(() => {
      store.dispatch(signInOpened());
    });

    expect(await screen.findByRole('dialog', { name: 'Se connecter' })).toBeInTheDocument();
  });

  it('keeps the sign-in dialog open when the screen changes', async () => {
    const { store, rerender } = renderWithStore({
      ui: (
        <SessionFrame>
          <h1>Connexion</h1>
        </SessionFrame>
      )
    });

    act(() => {
      store.dispatch(signInOpened());
    });

    const dialog = await screen.findByRole('dialog', { name: 'Se connecter' });

    rerender(
      <Provider store={store}>
        <SessionFrame>
          <h1>Rejoindre</h1>
        </SessionFrame>
      </Provider>
    );

    expect(screen.getByRole('dialog', { name: 'Se connecter' })).toBe(dialog);
  });

  it('shows the toast of the page, such as an account that fails to load', () => {
    const { store } = renderWithStore({ ui: <SessionFrame /> });

    act(() => {
      store.dispatch(reportAccountUnavailable());
    });

    expect(screen.getByText('Compte indisponible')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Recharger' })).toBeInTheDocument();
  });
});
