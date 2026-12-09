import { act, fireEvent, screen, waitFor } from '@testing-library/react';

import { renderWithStore } from '../../../app/testUtils';
import { signInFailed, signInOpened, signInRequested } from '../accountSlice';
import { SIGNED_IN_FLAG_KEY } from '../constants';
import { SignInDialog } from './SignInDialog';

const GITHUB_ADDRESS = 'https://github.com/login/oauth/authorize?state=y';

/** Renders the dialog open, after a button that opened it, with the focus on that button. */
const renderOpen = (failedProvider: 'google' | 'github' | null = null) => {
  const opener = document.body.appendChild(document.createElement('button'));
  opener.focus();
  const rendered = renderWithStore({ ui: <SignInDialog /> });

  act(() => {
    rendered.store.dispatch(signInOpened({ failedProvider }));
  });

  return { ...rendered, opener, dialog: screen.getByRole('dialog', { name: 'Se connecter' }) };
};

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('SignInDialog', () => {
  it('opens as a modal dialog, named and described, the focus on « Fermer »', () => {
    const { dialog } = renderOpen();

    expect(dialog).toHaveAttribute('open');
    expect(dialog).toHaveClass('e-modal', 'sign-in');
    expect(dialog).toHaveAccessibleDescription(
      'Votre historique, vos notes et vos calculs épinglés vous suivent sur tous vos appareils. ' +
        'Sans compte, ils restent sur celui-ci.'
    );
    expect(screen.getByRole('button', { name: 'Fermer' })).toHaveFocus();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('offers Google then GitHub, with their logos hidden', () => {
    renderOpen();
    const buttons = [
      screen.getByRole('button', { name: 'Continuer avec Google' }),
      screen.getByRole('button', { name: 'Continuer avec GitHub' })
    ];

    expect(screen.getAllByRole('button', { name: /^Continuer avec/ })).toEqual(buttons);
    expect(screen.queryByRole('button', { name: /Facebook/ })).toBeNull();

    for (const button of buttons) {
      expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      expect(button).toHaveAttribute('aria-disabled', 'false');
    }
  });

  it('links the privacy policy', () => {
    renderOpen();

    expect(screen.getByRole('link', { name: 'politique de confidentialité' })).toHaveAttribute(
      'href',
      '/confidentialite'
    );
    expect(screen.getByText(/Aucun mot de passe à retenir/)).toHaveTextContent(
      'Aucun mot de passe à retenir. En continuant, vous acceptez la politique de confidentialité.'
    );
  });

  it('shows the refusal banner of the service that refused', () => {
    renderOpen('github');

    expect(screen.getByRole('alert')).toHaveTextContent(
      "La connexion avec GitHub n'a pas abouti. Réessayez ou choisissez un autre compte."
    );
  });

  it('leaves for the service once the Worker gives its address, the flag set', async () => {
    const send = vi.fn<typeof fetch>(async () => Response.json({ url: GITHUB_ADDRESS }));
    vi.stubGlobal('fetch', send);
    const { user, page, storage } = renderOpen();

    await user.click(screen.getByRole('button', { name: 'Continuer avec GitHub' }));

    await waitFor(() => expect(page.assign).toHaveBeenCalledWith(GITHUB_ADDRESS));
    expect(storage.items.get(SIGNED_IN_FLAG_KEY)).toBe('1');
    expect(JSON.parse(String(send.mock.calls[0][1]?.body))).toMatchObject({
      provider: 'github',
      callbackURL: '/',
      errorCallbackURL: '/?connexion=github'
    });
  });

  it('waits, both buttons disabled, while the Worker gives the address', async () => {
    const send = vi.fn<typeof fetch>(() => new Promise(() => undefined));
    vi.stubGlobal('fetch', send);
    const { store } = renderOpen();

    act(() => {
      store.dispatch(signInRequested('google'));
    });
    await waitFor(() => expect(send).toHaveBeenCalledOnce());

    const google = screen.getByRole('button', { name: 'Continuer avec Google' });
    const github = screen.getByRole('button', { name: 'Continuer avec GitHub' });

    expect(google).toHaveAttribute('aria-disabled', 'true');
    expect(google).toHaveAttribute('aria-busy', 'true');
    expect(github).toHaveAttribute('aria-disabled', 'true');
    expect(github).toHaveAttribute('aria-busy', 'false');
  });

  it('sends nothing more while it waits', async () => {
    const send = vi.fn<typeof fetch>(() => new Promise(() => undefined));
    vi.stubGlobal('fetch', send);
    const { user } = renderOpen();

    await user.click(screen.getByRole('button', { name: 'Continuer avec Google' }));
    await waitFor(() => expect(send).toHaveBeenCalledOnce());
    await user.click(screen.getByRole('button', { name: 'Continuer avec GitHub' }));

    expect(send).toHaveBeenCalledOnce();
  });

  it('shows the refusal banner when the Worker cannot start the sign-in', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn<typeof fetch>(async () => new Response(null, { status: 503 }))
    );
    const { user, page } = renderOpen();

    await user.click(screen.getByRole('button', { name: 'Continuer avec Google' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('La connexion avec Google');
    expect(page.assign).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Continuer avec Google' })).toHaveAttribute(
      'aria-disabled',
      'false'
    );
  });

  it('closes with « Fermer », the focus back on what opened it', async () => {
    const { user, store, opener, unmount } = renderOpen();

    await user.click(screen.getByRole('button', { name: 'Fermer' }));

    expect(store.getState().account.signIn.isOpen).toBe(false);
    unmount();
    expect(opener).toHaveFocus();
  });

  it('closes with Escape', () => {
    const { dialog, store } = renderOpen('google');

    fireEvent(dialog, new Event('cancel', { cancelable: true }));

    expect(store.getState().account.signIn).toEqual({
      isOpen: false,
      failedProvider: null,
      pendingProvider: null,
      returnsToAccount: false
    });
  });

  it('keeps the banner of a later refusal', () => {
    const { store } = renderOpen();

    act(() => {
      store.dispatch(signInFailed('google'));
    });

    expect(screen.getByRole('alert')).toHaveTextContent('Google');
  });
});
