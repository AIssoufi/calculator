import { act, screen, waitFor } from '@testing-library/react';

import { createTestPage, renderWithStore } from '../../../../app/testUtils';
import { sessionChecked } from '../../accountSlice';
import { stubAcceptingWorker, stubRefusingWorker, TEST_USER } from '../../testUtils';
import { AccountDeletion } from './AccountDeletion';

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Renders the deletion on « Mon compte », for a signed-in user. */
const renderDeletion = () => {
  const rendered = renderWithStore({ ui: <AccountDeletion />, page: createTestPage('/compte') });

  act(() => {
    rendered.store.dispatch(sessionChecked(TEST_USER));
  });

  return rendered;
};

/** Gives the button of the deletion, whatever its label. */
const getDeleteButton = () => screen.getByRole('button', { name: /^Supprimer/ });

describe('AccountDeletion', () => {
  it('says what a deletion erases, under its heading', () => {
    renderDeletion();

    expect(screen.getByRole('region', { name: 'Supprimer mon compte' })).toHaveTextContent(
      'Votre historique, vos notes et vos réglages sont effacés de nos serveurs sous 30 jours. ' +
        'Les calculs déjà sur vos appareils y restent.'
    );
    expect(getDeleteButton()).toHaveAccessibleName('Supprimer mon compte');
    expect(getDeleteButton()).toHaveAttribute('aria-disabled', 'false');
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('asks to type SUPPRIMER first, the focus on the field, the button waiting', async () => {
    const send = stubAcceptingWorker();
    const { user } = renderDeletion();

    await user.click(getDeleteButton());

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Cette action est définitive. Tapez SUPPRIMER pour confirmer.'
    );
    expect(screen.getByRole('textbox', { name: 'Confirmation' })).toHaveFocus();
    expect(screen.getByRole('textbox', { name: 'Confirmation' })).toHaveAttribute(
      'placeholder',
      'SUPPRIMER'
    );
    expect(getDeleteButton()).toHaveAttribute('aria-disabled', 'true');

    await user.click(getDeleteButton());
    await user.keyboard('{Enter}');

    expect(send).not.toHaveBeenCalled();
  });

  it.each(['SUPPRIME', 'DELETE', 'supprimé'])('keeps the button waiting for %j', async typed => {
    const { user } = renderDeletion();

    await user.click(getDeleteButton());
    await user.keyboard(typed);

    expect(getDeleteButton()).toHaveAccessibleName('Supprimer mon compte');
    expect(getDeleteButton()).toHaveAttribute('aria-disabled', 'true');
  });

  it('deletes the account with « Supprimer définitivement », then leaves for the calculator', async () => {
    const send = stubAcceptingWorker();
    const { user, store, page } = renderDeletion();

    await user.click(getDeleteButton());
    await user.keyboard(' supprimer ');

    expect(getDeleteButton()).toHaveAccessibleName('Supprimer définitivement');
    expect(getDeleteButton().querySelector('svg')).toBeNull();

    await user.click(getDeleteButton());

    await waitFor(() => expect(page.assign).toHaveBeenCalledWith('/'));
    expect(send).toHaveBeenCalledWith('/api/auth/delete-user', expect.anything());
    expect(store.getState().account.status).toBe('signedOut');
  });

  it('deletes the account with Enter in the field', async () => {
    const send = stubAcceptingWorker();
    const { user } = renderDeletion();

    await user.click(getDeleteButton());
    await user.keyboard('SUPPRIMER{Enter}');

    await waitFor(() => expect(send).toHaveBeenCalledOnce());
  });

  it('sends one deletion only while the Worker deletes', async () => {
    const send = vi.fn<typeof fetch>(() => new Promise(() => undefined));
    vi.stubGlobal('fetch', send);
    const { user } = renderDeletion();

    await user.click(getDeleteButton());
    await user.keyboard('SUPPRIMER');
    await user.click(getDeleteButton());
    await waitFor(() => expect(send).toHaveBeenCalledOnce());
    await user.click(getDeleteButton());

    expect(getDeleteButton()).toHaveAttribute('aria-disabled', 'true');
    expect(getDeleteButton()).toHaveAttribute('aria-busy', 'true');
    expect(send).toHaveBeenCalledOnce();
  });

  it('says so and lets the user try again when the Worker refuses', async () => {
    stubRefusingWorker();
    const { user, store, page } = renderDeletion();

    await user.click(getDeleteButton());
    await user.keyboard('SUPPRIMER');
    await user.click(getDeleteButton());

    await waitFor(() =>
      expect(store.getState().toast.shown?.message).toBe('Suppression impossible')
    );
    expect(getDeleteButton()).toHaveAttribute('aria-disabled', 'false');
    expect(page.assign).not.toHaveBeenCalled();
  });
});
