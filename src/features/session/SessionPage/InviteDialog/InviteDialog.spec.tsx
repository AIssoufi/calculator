import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { setupStore } from '../../../../app/store';
import { renderWithStore } from '../../../../app/testUtils';
import { readTokenProperty } from '../../../effects/testUtils';
import { createMemoryStorage } from '../../../history/testUtils';
import { HOST, OWN, buildParticipant } from '../../client/testUtils';
import type { InviteDialogProps } from './InviteDialog';
import { InviteDialog } from './InviteDialog';

/** The invitation link of the tests. */
const LINK = 'https://calculator.issoufi.fr/s/q7Hk2Lm9Xa4TbN8vRc3PwE';

/** Label of the field of the first name of the host. */
const NAME_LABEL = 'Votre prénom, vu par les invités';

const SARAH = buildParticipant();

/** Parameters of {@link renderDialog}. */
interface RenderDialogParams {
  /** Props of the dialog, after the link. */
  props?: InviteDialogProps;
  /** The share menu of the browser, `navigator.share`, or none. */
  share?: (data: ShareData) => Promise<void>;
  /** Whether the browser can copy, with the clipboard of a secure context. @default true */
  canCopy?: boolean;
}

/**
 * Renders Inviter, opened from a button of the page that had the focus, with the clipboard and the
 * share menu of the browser it is given. The store is set up here, without user-event, whose
 * clipboard would replace the one of the test.
 */
const renderDialog = ({ props = {}, share, canCopy = true }: RenderDialogParams = {}) => {
  const writeText = vi.fn(() => Promise.resolve());
  const opener = document.createElement('button');
  const store = setupStore({
    storage: createMemoryStorage({}),
    clipboard: { writeText },
    readProperty: readTokenProperty,
    reload: () => {}
  });

  document.body.append(opener);
  opener.focus();
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: canCopy ? { writeText } : undefined
  });
  Object.defineProperty(navigator, 'share', { configurable: true, value: share });

  const rendered = render(
    <Provider store={store}>
      <InviteDialog link={LINK} {...props} />
    </Provider>
  );

  return {
    ...rendered,
    opener,
    writeText,
    dialog: screen.getByRole('dialog', { name: 'Calculer à plusieurs' })
  };
};

/** The props of the host before the session exists. */
const draftProps = (overrides: InviteDialogProps = {}): InviteDialogProps => ({
  isHost: true,
  isDraft: true,
  onCreate: vi.fn(name => name.trim() !== ''),
  ...overrides
});

/** The props of Adam hosting a session that Sarah joined. */
const hostProps = (overrides: InviteDialogProps = {}): InviteDialogProps => ({
  isHost: true,
  participants: [HOST, SARAH],
  you: HOST.id,
  ...overrides
});

describe('InviteDialog', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'clipboard');
    vi.restoreAllMocks();
    document.body.innerHTML = '';
  });

  describe('before the session exists', () => {
    it('offers the demonstration under its text until the session exists, the focus on the name', () => {
      const onOpenDemo = vi.fn();

      renderDialog({ props: draftProps({ onOpenDemo }) });

      const link = screen.getByRole('button', { name: 'Voir une démonstration' });

      expect(link.parentElement).toHaveTextContent(/^Personne à inviter pour l’instant \?/);
      expect(screen.getByRole('textbox', { name: NAME_LABEL })).toHaveFocus();

      fireEvent.click(link);
      expect(onOpenDemo).toHaveBeenCalledOnce();
    });

    it('offers no demonstration once the session exists, to the host or to a guest', () => {
      renderDialog({ props: { isHost: true, participants: [HOST, OWN], you: HOST.id } });

      expect(screen.queryByRole('button', { name: 'Voir une démonstration' })).toBeNull();
    });

    it('opens as a modal dialog, the focus on the first name, with the texts of the mockup', () => {
      const { dialog } = renderDialog({ props: draftProps() });

      expect(dialog).toHaveAttribute('open');
      expect(screen.getByRole('textbox', { name: NAME_LABEL })).toHaveFocus();
      expect(dialog).toHaveTextContent(
        'Toute personne qui a ce lien rejoint votre calculatrice. Elle voit votre curseur et vos calculs, vous voyez les siens.'
      );
      expect(dialog).toHaveTextContent(
        "Le lien cesse de fonctionner dès que vous terminez la session. Personne n'a besoin de compte pour rejoindre."
      );
      expect(screen.getByRole('textbox', { name: "Lien d'invitation" })).toHaveValue(LINK);
      expect(screen.queryByRole('button', { name: /^Terminer/ })).toBeNull();
    });

    it('keeps the link from going out without a first name, and says so on the field', () => {
      const onCreate = vi.fn(() => false);
      const { writeText } = renderDialog({ props: draftProps({ onCreate }) });
      const copy = screen.getByRole('button', { name: 'Copier le lien' });
      const field = screen.getByRole('textbox', { name: NAME_LABEL });

      expect(copy).toHaveAttribute('aria-disabled', 'true');

      copy.focus();
      fireEvent.click(copy);

      expect(onCreate).toHaveBeenCalledExactlyOnceWith('');
      expect(field).toHaveAttribute('aria-invalid', 'true');
      expect(field).toHaveFocus();
      expect(writeText).not.toHaveBeenCalled();

      fireEvent.change(field, { target: { value: 'A' } });

      expect(field).not.toHaveAttribute('aria-invalid');
    });

    it('creates the session and copies the link, with its toast inside the dialog', async () => {
      const onCreate = vi.fn(() => true);
      const { writeText, dialog } = renderDialog({ props: draftProps({ onCreate }) });

      fireEvent.change(screen.getByRole('textbox', { name: NAME_LABEL }), {
        target: { value: 'Adam' }
      });

      expect(screen.getByRole('button', { name: 'Copier le lien' })).not.toHaveAttribute(
        'aria-disabled'
      );

      fireEvent.click(screen.getByRole('button', { name: 'Copier le lien' }));

      expect(onCreate).toHaveBeenCalledExactlyOnceWith('Adam');
      await waitFor(() => expect(writeText).toHaveBeenCalledExactlyOnceWith(LINK));
      expect(await within(dialog).findByText('Lien copié')).toBeVisible();
    });

    it('creates the session with Enter in the field', () => {
      const onCreate = vi.fn(() => true);

      renderDialog({ props: draftProps({ onCreate }) });
      fireEvent.change(screen.getByRole('textbox', { name: NAME_LABEL }), {
        target: { value: 'Adam' }
      });
      fireEvent.submit(screen.getByRole('textbox', { name: NAME_LABEL }));

      expect(onCreate).toHaveBeenCalledExactlyOnceWith('Adam');
    });

    it('creates the session when the link takes the focus with a first name, and not without', () => {
      const onCreate = vi.fn(() => true);

      renderDialog({ props: draftProps({ onCreate }) });

      const link = screen.getByRole('textbox', { name: "Lien d'invitation" });

      fireEvent.focus(link);

      expect(onCreate).not.toHaveBeenCalled();

      fireEvent.change(screen.getByRole('textbox', { name: NAME_LABEL }), {
        target: { value: 'Adam' }
      });
      fireEvent.focus(link);

      expect(onCreate).toHaveBeenCalledExactlyOnceWith('Adam');
    });

    it('shows the host first as « Vous », with the initial being typed', () => {
      renderDialog({ props: draftProps() });
      fireEvent.change(screen.getByRole('textbox', { name: NAME_LABEL }), {
        target: { value: 'Zoé' }
      });

      const [row] = screen.getAllByRole('listitem');

      expect(row).toHaveTextContent('ZVousHôte');
      expect(screen.getByText('3 places libres')).toBeInTheDocument();
    });
  });

  describe('for the host of a session', () => {
    it('renames the host when the field is left with a new first name', () => {
      const onRename = vi.fn(() => true);

      renderDialog({ props: hostProps({ onRename }) });

      const field = screen.getByRole('textbox', { name: NAME_LABEL });

      expect(field).toHaveValue('Adam');

      fireEvent.change(field, { target: { value: 'Adama' } });
      fireEvent.blur(field);

      expect(onRename).toHaveBeenCalledExactlyOnceWith('Adama');
      expect(field).toHaveValue('Adama');
    });

    it('puts the first name of the session back when the new one is refused', () => {
      const onRename = vi.fn(() => false);

      renderDialog({ props: hostProps({ onRename }) });

      const field = screen.getByRole('textbox', { name: NAME_LABEL });

      fireEvent.change(field, { target: { value: '   ' } });
      fireEvent.submit(field);

      expect(onRename).toHaveBeenCalledExactlyOnceWith('   ');
      expect(field).toHaveValue('Adam');
    });

    it('lets the host choose what the guests may do', () => {
      const onChooseGuestRole = vi.fn();

      renderDialog({ props: hostProps({ onChooseGuestRole, guestRole: 'watch' }) });

      const group = screen.getByRole('group', { name: 'Droits des invités' });

      expect(within(group).getByRole('button', { name: 'Peuvent regarder' })).toHaveAttribute(
        'aria-pressed',
        'true'
      );
      expect(within(group).getByRole('button', { name: 'Peuvent calculer' })).toHaveAttribute(
        'aria-pressed',
        'false'
      );

      fireEvent.click(within(group).getByRole('button', { name: 'Peuvent calculer' }));

      expect(onChooseGuestRole).toHaveBeenCalledExactlyOnceWith('calculate');
      expect(screen.getAllByRole('listitem')[1]).toHaveTextContent('Peut regarder');
    });

    it('removes a guest and ends the session after the confirmation', () => {
      const onRemove = vi.fn();
      const onEnd = vi.fn();

      renderDialog({ props: hostProps({ onRemove, onEnd }) });
      fireEvent.click(screen.getByRole('button', { name: 'Retirer Sarah' }));

      expect(onRemove).toHaveBeenCalledExactlyOnceWith(SARAH);

      fireEvent.click(
        screen.getByRole('button', { name: 'Terminer la session pour tout le monde' })
      );

      expect(screen.getByRole('alert')).toHaveTextContent(/^Sarah verra/);

      fireEvent.click(screen.getByRole('button', { name: 'Terminer' }));

      expect(onEnd).toHaveBeenCalledOnce();
    });

    it('manages nothing while the connection is lost', () => {
      const onChooseGuestRole = vi.fn();
      const onRemove = vi.fn();

      renderDialog({ props: hostProps({ canManage: false, onChooseGuestRole, onRemove }) });
      fireEvent.click(screen.getByRole('button', { name: 'Peuvent regarder' }));
      fireEvent.click(screen.getByRole('button', { name: 'Retirer Sarah' }));

      expect(screen.getByRole('button', { name: 'Peuvent regarder' })).toHaveAttribute(
        'aria-disabled',
        'true'
      );
      expect(
        screen.getByRole('button', { name: 'Terminer la session pour tout le monde' })
      ).toHaveAttribute('aria-disabled', 'true');
      expect(onChooseGuestRole).not.toHaveBeenCalled();
      expect(onRemove).not.toHaveBeenCalled();
    });

    it('copies the link without creating anything', async () => {
      const onCreate = vi.fn();
      const { writeText } = renderDialog({ props: hostProps({ onCreate }) });

      fireEvent.click(screen.getByRole('button', { name: 'Copier le lien' }));

      await waitFor(() => expect(writeText).toHaveBeenCalledExactlyOnceWith(LINK));
      expect(onCreate).not.toHaveBeenCalled();
    });
  });

  describe('for a guest', () => {
    it('shows the link, the participants and the texts of the host, the focus on « Fermer »', () => {
      const { dialog } = renderDialog({ props: { participants: [HOST, OWN], you: OWN.id } });

      expect(screen.getByRole('button', { name: 'Fermer' })).toHaveFocus();
      expect(dialog).toHaveTextContent(
        "Toute personne qui a ce lien rejoint la calculatrice d'Adam. Elle voit votre curseur et vos calculs, vous voyez les siens."
      );
      expect(dialog).toHaveTextContent(
        "Le lien cesse de fonctionner dès qu'Adam termine la session. Personne n'a besoin de compte pour rejoindre."
      );
      expect(screen.queryByRole('textbox', { name: NAME_LABEL })).toBeNull();
      expect(screen.queryByRole('group')).toBeNull();
      expect(screen.queryByRole('button', { name: /^Retirer/ })).toBeNull();
      expect(screen.queryByRole('button', { name: /^Terminer/ })).toBeNull();
      expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('KVousPeut calculer');
    });
  });

  describe('« Envoyer l’invitation… »', () => {
    it('shows only where the browser has a share menu, nor « Copier le lien » without a clipboard', () => {
      renderDialog({ props: hostProps(), canCopy: false });

      expect(screen.queryByRole('button', { name: "Envoyer l'invitation…" })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Copier le lien' })).toBeNull();
    });

    it('opens the share menu with the link, once the session exists', async () => {
      const share = vi.fn(() => Promise.resolve());
      const onCreate = vi.fn(() => true);

      renderDialog({ props: draftProps({ onCreate }), share });
      fireEvent.change(screen.getByRole('textbox', { name: NAME_LABEL }), {
        target: { value: 'Adam' }
      });
      fireEvent.click(screen.getByRole('button', { name: "Envoyer l'invitation…" }));

      expect(onCreate).toHaveBeenCalledExactlyOnceWith('Adam');
      await waitFor(() =>
        expect(share).toHaveBeenCalledExactlyOnceWith({ title: 'Calculer à plusieurs', url: LINK })
      );
    });

    it('opens no share menu without a first name', () => {
      const share = vi.fn(() => Promise.resolve());

      renderDialog({ props: draftProps({ onCreate: vi.fn(() => false) }), share });
      fireEvent.click(screen.getByRole('button', { name: "Envoyer l'invitation…" }));

      expect(share).not.toHaveBeenCalled();
    });

    it('says nothing when the menu closes without sharing, and says when it fails', async () => {
      const share = vi
        .fn<(data: ShareData) => Promise<void>>()
        .mockRejectedValueOnce(new DOMException('closed', 'AbortError'))
        .mockRejectedValueOnce(new DOMException('refused', 'NotAllowedError'));
      const { dialog } = renderDialog({ props: hostProps(), share });
      const button = screen.getByRole('button', { name: "Envoyer l'invitation…" });

      await act(async () => {
        fireEvent.click(button);
        await Promise.resolve();
      });

      expect(within(dialog).queryByText('Partage impossible')).toBeNull();

      fireEvent.click(button);

      expect(await within(dialog).findByText('Partage impossible')).toBeVisible();
    });
  });

  describe('closing', () => {
    it('closes with « Fermer » and with Escape', () => {
      const onClose = vi.fn();
      const { dialog } = renderDialog({ props: hostProps({ onClose }) });

      fireEvent.click(screen.getByRole('button', { name: 'Fermer' }));
      fireEvent(dialog, new Event('cancel', { cancelable: true }));

      expect(onClose).toHaveBeenCalledTimes(2);
    });

    it('gives the focus back to the button that opened it', () => {
      const { unmount, opener } = renderDialog({ props: hostProps() });

      unmount();

      expect(opener).toHaveFocus();
    });

    it('gives the focus to the button « Inviter » of the page when its opener went away', () => {
      const { unmount, opener } = renderDialog({ props: hostProps() });
      const inviteButton = document.createElement('button');

      inviteButton.className = 'invite-button';
      opener.remove();
      document.body.append(inviteButton);
      unmount();

      expect(inviteButton).toHaveFocus();
    });

    it("gives the focus to « Inviter quelqu'un d'autre » of a phone when « Inviter » cannot take it", () => {
      const { unmount, opener } = renderDialog({ props: hostProps() });
      const headerButton = document.createElement('button');
      const footerButton = document.createElement('button');

      // A disabled button stands for the header of a phone, which hides « Inviter ».
      headerButton.className = 'e-chip invite-button session-tools__wide';
      headerButton.disabled = true;
      footerButton.className = 'session-footer-tools__button session-footer-tools__button--invite';
      opener.disabled = true;
      document.body.append(headerButton, footerButton);
      unmount();

      expect(footerButton).toHaveFocus();
    });

    it('leaves the focus on the page when no button that opens Inviter can take it', () => {
      const { unmount, opener } = renderDialog({ props: hostProps() });

      opener.remove();
      unmount();

      expect(document.body).toHaveFocus();
    });
  });

  it('renders a guest view without a link nor participants, given no props', () => {
    renderWithStore({ ui: <InviteDialog /> });

    expect(screen.getByRole('dialog', { name: 'Calculer à plusieurs' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: "Lien d'invitation" })).toHaveValue('');
    expect(screen.getByText('4 places libres')).toBeInTheDocument();
  });
});
