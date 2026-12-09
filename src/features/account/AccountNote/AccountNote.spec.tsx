import { act, screen } from '@testing-library/react';

import { renderWithStore } from '../../../app/testUtils';
import { stubMatchMedia } from '../../effects/testUtils';
import { sessionCheckStarted, sessionChecked } from '../accountSlice';
import { TEST_USER } from '../testUtils';
import { AccountNote } from './AccountNote';

const TEXT = 'Les calculs restent sur cet appareil.';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AccountNote', () => {
  it('invites a visitor to sign in, which opens the sign-in dialog', async () => {
    const { container, store, user } = renderWithStore({
      ui: <AccountNote text={TEXT} className="history__footer" />
    });

    expect(container.firstElementChild).toHaveTextContent(
      'Les calculs restent sur cet appareil. Se connecter pour les retrouver partout.'
    );
    expect(container.firstElementChild).toHaveClass('history__footer');

    await user.click(screen.getByRole('button', { name: 'Se connecter' }));

    expect(store.getState().account.signIn.isOpen).toBe(true);
  });

  it('keeps the reminder alone while the app asks the Worker for the session', () => {
    const { store } = renderWithStore({ ui: <AccountNote text={TEXT} /> });

    act(() => {
      store.dispatch(sessionCheckStarted());
    });

    expect(screen.getByText(TEXT).tagName).toBe('P');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('keeps the reminder alone once signed in, the avatar in the header', () => {
    const { store } = renderWithStore({ ui: <AccountNote text={TEXT} /> });

    act(() => {
      store.dispatch(sessionChecked(TEST_USER));
    });

    expect(screen.getByText(TEXT)).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows the avatar beside the reminder on a phone once signed in (M12)', async () => {
    stubMatchMedia(true);
    const { store, container } = renderWithStore({
      ui: <AccountNote text={TEXT} className="history__footer" />
    });

    act(() => {
      store.dispatch(sessionChecked(TEST_USER));
    });

    const avatar = await screen.findByRole('button', { name: "Compte d'Adam Issoufi" });

    expect(container.firstElementChild).toHaveClass('history__footer', 'account-note');
    expect(container.firstElementChild).toContainElement(avatar);
    expect(container.querySelector('.account-menu-button--above')).toContainElement(avatar);
  });

  it('renders nothing without a text once signed in, as while the history syncs', () => {
    const { store, container } = renderWithStore({
      ui: <AccountNote className="history__footer" />
    });

    act(() => {
      store.dispatch(sessionChecked(TEST_USER));
    });

    expect(container).toBeEmptyDOMElement();
  });

  it('keeps the avatar alone without a text on a phone once signed in', async () => {
    stubMatchMedia(true);
    const { store, container } = renderWithStore({
      ui: <AccountNote className="history__footer" />
    });

    act(() => {
      store.dispatch(sessionChecked(TEST_USER));
    });

    expect(
      await screen.findByRole('button', { name: "Compte d'Adam Issoufi" })
    ).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass('account-note');
  });

  it('renders the link alone without props', () => {
    const { container } = renderWithStore({ ui: <AccountNote /> });

    expect(container.firstElementChild).toHaveTextContent(
      'Se connecter pour les retrouver partout.'
    );
  });
});
