import { act, screen, waitFor } from '@testing-library/react';

import { prepareLazyChunk, renderWithStore } from '../../../app/testUtils';
import { stubMatchMedia } from '../../effects/testUtils';
import { sessionCheckStarted, sessionChecked } from '../accountSlice';
import { refuseLocalStorage, TEST_USER } from '../testUtils';
import { AccountEntry, type AccountEntryPart } from './AccountEntry';

prepareLazyChunk(() => import('../AccountMenuButton/AccountMenuButton'));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AccountEntry', () => {
  it('shows « Se connecter » to a visitor', () => {
    renderWithStore({ ui: <AccountEntry /> });

    expect(screen.getByRole('button', { name: 'Se connecter' })).toBeInTheDocument();
  });

  it('shows a skeleton of the avatar while the app asks the Worker for the session', () => {
    const { store, container } = renderWithStore({ ui: <AccountEntry /> });

    act(() => {
      store.dispatch(sessionCheckStarted());
    });

    expect(container.querySelector('.account-skeleton')).not.toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('leaves the place of « Se connecter » empty while the app asks', () => {
    const { store, container } = renderWithStore({ ui: <AccountEntry part="signIn" /> });

    act(() => {
      store.dispatch(sessionCheckStarted());
    });

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the avatar, loaded on demand, once the user signed in', async () => {
    const { store } = renderWithStore({ ui: <AccountEntry /> });

    act(() => {
      store.dispatch(sessionChecked(TEST_USER));
    });

    expect(
      await screen.findByRole('button', { name: "Compte d'Adam Issoufi" })
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Se connecter' })).toBeNull();
  });

  it('leaves both to the history sheet on a phone (M12)', () => {
    stubMatchMedia(true);
    const { store, container } = renderWithStore({ ui: <AccountEntry /> });

    expect(container).toBeEmptyDOMElement();

    act(() => {
      store.dispatch(sessionChecked(TEST_USER));
    });

    expect(container).toBeEmptyDOMElement();
  });

  it('shows « Se connecter » alone in the place of the sign-in', async () => {
    const { store, container } = renderWithStore({ ui: <AccountEntry part="signIn" /> });

    expect(screen.getByRole('button', { name: 'Se connecter' })).toBeInTheDocument();

    act(() => {
      store.dispatch(sessionChecked(TEST_USER));
    });

    await waitFor(() => {
      expect(container).toBeEmptyDOMElement();
    });
  });

  it('shows the avatar alone in the place of the avatar', async () => {
    // The request of the session stays pending, so that its answer never follows the session.
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(() => new Promise<Response>(() => undefined))
    );
    const { store, container } = renderWithStore({ ui: <AccountEntry part="avatar" /> });

    expect(container).toBeEmptyDOMElement();

    act(() => {
      store.dispatch(sessionCheckStarted());
    });

    expect(container.querySelector('.account-skeleton')).not.toBeNull();

    act(() => {
      store.dispatch(sessionChecked(TEST_USER));
    });

    expect(
      await screen.findByRole('button', { name: "Compte d'Adam Issoufi" })
    ).toBeInTheDocument();
  });

  it('shows « Se connecter » when the part is not one it knows', () => {
    renderWithStore({ ui: <AccountEntry part={'menu' as AccountEntryPart} /> });

    expect(screen.getByRole('button', { name: 'Se connecter' })).toBeInTheDocument();
  });

  it.each<AccountEntryPart | undefined>([undefined, 'signIn', 'avatar'])(
    'offers no « Se connecter » in a browser that refuses the storage, part %s (#323)',
    part => {
      refuseLocalStorage();
      const { container } = renderWithStore({ ui: <AccountEntry part={part} /> });

      expect(container).toBeEmptyDOMElement();
    }
  );
});
