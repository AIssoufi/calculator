import { act, screen } from '@testing-library/react';

import { ENGLISH_TRANSLATIONS } from '../../../app/english';
import { prepareLazyChunk, renderWithStore } from '../../../app/testUtils';
import { stubMatchMedia } from '../../effects/testUtils';
import { setLanguage } from '../../language/language';
import { sessionCheckStarted, sessionChecked } from '../accountSlice';
import { refuseLocalStorage, TEST_USER } from '../testUtils';
import { AccountNote } from './AccountNote';

prepareLazyChunk(() => import('../AccountMenuButton/AccountMenuButton'));

const TEXT = 'Les calculs restent sur cet appareil.';

// A Worker that never answers: the session that `sessionCheckStarted` asks for would otherwise
// fail later, out of `act`, while a slow machine still runs the test.
beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(() => new Promise<Response>(() => undefined))
  );
});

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

  it('invites a visitor to sign in in English, which opens the sign-in dialog', async () => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });
    const { container, store, user } = renderWithStore({
      ui: <AccountNote text="Calculations stay on this device." className="history__footer" />
    });

    expect(container.firstElementChild).toHaveTextContent(
      'Calculations stay on this device. Sign in to find them everywhere.'
    );

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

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

  it('shows the avatar beside the reminder on a phone once signed in', async () => {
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

  describe('in a browser that refuses the local storage (#323)', () => {
    beforeEach(() => {
      refuseLocalStorage();
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('says the sync is impossible, without « Se connecter »', () => {
      const { container } = renderWithStore({
        ui: <AccountNote text={TEXT} className="history__footer" />
      });

      expect(container.firstElementChild?.tagName).toBe('P');
      expect(container.firstElementChild).toHaveClass('history__footer');
      expect(container.firstElementChild).toHaveTextContent(
        /^Synchronisation impossible dans ce navigateur\. Les calculs restent sur cet appareil\.$/
      );
      expect(screen.queryByRole('button')).toBeNull();
    });

    it('says the sync is impossible in English', () => {
      setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });
      const { container } = renderWithStore({
        ui: <AccountNote text="Calculations stay on this device." className="history__footer" />
      });

      expect(container.firstElementChild).toHaveTextContent(
        /^This browser cannot sync\. Calculations stay on this device\.$/
      );
    });

    it.each(['', '   '])('says the first sentence alone with the blank text %j', text => {
      const { container } = renderWithStore({ ui: <AccountNote text={text} /> });

      expect(container.firstElementChild).toHaveTextContent(
        /^Synchronisation impossible dans ce navigateur\.$/
      );
    });

    it('says the first sentence alone without props', () => {
      const { container } = renderWithStore({ ui: <AccountNote /> });

      expect(container.firstElementChild).toHaveTextContent(
        /^Synchronisation impossible dans ce navigateur\.$/
      );
    });

    it('keeps the reminder alone while the app asks the Worker for the session', () => {
      const { store } = renderWithStore({ ui: <AccountNote text={TEXT} /> });

      act(() => {
        store.dispatch(sessionCheckStarted());
      });

      expect(screen.getByText(TEXT).tagName).toBe('P');
      expect(screen.queryByText(/Synchronisation impossible/)).toBeNull();
    });
  });
});
