import { act, fireEvent, screen, waitFor } from '@testing-library/react';

import { renderWithStore } from '../../../app/testUtils';
import { sessionChecked } from '../accountSlice';
import { stubAcceptingWorker, TEST_USER } from '../testUtils';
import { AccountMenuButton } from './AccountMenuButton';

const AVATAR_NAME = "Compte d'Adam Issoufi";
const ITEM_NAMES = ['Mon compte', 'Raccourcis clavier', 'Se déconnecter'];

/** Renders the avatar of a signed-in user, with a button after it to tab to. */
const renderSignedIn = (placement?: 'below' | 'above') => {
  const rendered = renderWithStore({
    ui: (
      <>
        <AccountMenuButton placement={placement} />
        <button type="button">Après</button>
      </>
    )
  });

  act(() => {
    rendered.store.dispatch(sessionChecked(TEST_USER));
  });

  return { ...rendered, avatar: screen.getByRole('button', { name: AVATAR_NAME }) };
};

/** Gives the items of the open menu. */
const getItems = () => screen.getAllByRole('menuitem');

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AccountMenuButton', () => {
  it('renders nothing while no user is signed in', () => {
    const { container } = renderWithStore({ ui: <AccountMenuButton /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('is a menu button that shows the initial of the user, the menu closed', () => {
    const { avatar } = renderSignedIn();

    expect(avatar).toHaveTextContent('A');
    expect(avatar).toHaveAttribute('aria-haspopup', 'menu');
    expect(avatar).toHaveAttribute('aria-expanded', 'false');
    expect(avatar).not.toHaveAttribute('aria-controls');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('opens the menu under the avatar on its first item, named by the avatar', async () => {
    const { avatar, user, container } = renderSignedIn();

    await user.click(avatar);
    const menu = screen.getByRole('menu', { name: AVATAR_NAME });

    expect(avatar).toHaveAttribute('aria-expanded', 'true');
    expect(avatar).toHaveAttribute('aria-controls', menu.id);
    expect(getItems().map(item => item.textContent)).toEqual(ITEM_NAMES);
    expect(getItems()[0]).toHaveFocus();
    expect(menu).toHaveAccessibleDescription('Adam Issoufi adam@issoufi.fr · connecté avec Google');
    expect(container.querySelector('.account-menu-button--below')).toContainElement(menu);
  });

  it('opens above the avatar at the bottom of the history sheet', async () => {
    const { avatar, user, container } = renderSignedIn('above');

    await user.click(avatar);

    expect(container.querySelector('.account-menu-button--above')).toContainElement(
      screen.getByRole('menu')
    );
  });

  it('closes with a second press on the avatar', async () => {
    const { avatar, user } = renderSignedIn();

    await user.click(avatar);
    await user.click(avatar);

    expect(screen.queryByRole('menu')).toBeNull();
    expect(avatar).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens on the first item with Enter and ArrowDown, on the last with ArrowUp', async () => {
    const { avatar, user } = renderSignedIn();

    avatar.focus();
    await user.keyboard('{ArrowUp}');
    expect(getItems()[2]).toHaveFocus();

    await user.keyboard('{Escape}');
    await user.keyboard('{ArrowDown}');
    expect(getItems()[0]).toHaveFocus();

    await user.keyboard('{Escape}');
    await user.keyboard('{Enter}');
    expect(getItems()[0]).toHaveFocus();
  });

  it('moves between the items with the arrows, Home and End, round the ends', async () => {
    const { avatar, user } = renderSignedIn();

    await user.click(avatar);
    await user.keyboard('{ArrowDown}');
    expect(getItems()[1]).toHaveFocus();

    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(getItems()[0]).toHaveFocus();

    await user.keyboard('{ArrowUp}');
    expect(getItems()[2]).toHaveFocus();

    await user.keyboard('{Home}');
    expect(getItems()[0]).toHaveFocus();

    await user.keyboard('{End}');
    expect(getItems()[2]).toHaveFocus();
  });

  it('keeps every item out of the order of Tab', async () => {
    const { avatar, user } = renderSignedIn();

    await user.click(avatar);

    for (const item of getItems()) {
      expect(item).toHaveAttribute('tabindex', '-1');
    }
  });

  it('closes with Escape and gives the focus back to the avatar', async () => {
    const { avatar, user } = renderSignedIn();

    await user.click(avatar);
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).toBeNull();
    expect(avatar).toHaveFocus();
  });

  it('cancels the Escape that closes it, and leaves the next one to the page', async () => {
    const { avatar, user } = renderSignedIn();

    await user.click(avatar);

    // `fireEvent` gives false for a cancelled event.
    expect(fireEvent.keyDown(getItems()[0], { key: 'Escape' })).toBe(false);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(fireEvent.keyDown(avatar, { key: 'Escape' })).toBe(true);
  });

  it('closes with Escape once a press on the name has taken the focus out of it', async () => {
    const { avatar, user } = renderSignedIn();

    await user.click(avatar);
    await user.click(screen.getByText('Adam Issoufi'));
    expect(document.body).toHaveFocus();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).toBeNull();
    expect(avatar).toHaveFocus();
  });

  it('stays open for the other keys', async () => {
    const { avatar, user } = renderSignedIn();

    await user.click(avatar);
    await user.keyboard('7+h?{Backspace}');

    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(getItems()[0]).toHaveFocus();
  });

  it('leaves alone an Escape that something else handled', async () => {
    const { avatar, user } = renderSignedIn();
    const handler = (event: Event) => event.preventDefault();

    await user.click(avatar);
    document.body.addEventListener('keydown', handler);
    await user.keyboard('{Escape}');
    document.body.removeEventListener('keydown', handler);

    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('leaves Escape to a dialog that opened above it', async () => {
    const { avatar, user } = renderSignedIn();

    await user.click(avatar);

    const dialog = document.body.appendChild(document.createElement('dialog'));

    dialog.setAttribute('open', '');

    expect(fireEvent.keyDown(dialog, { key: 'Escape' })).toBe(true);
    expect(screen.getByRole('menu')).toBeInTheDocument();

    dialog.remove();
  });

  it('closes with Escape inside the open dialog that holds it, which stays open', async () => {
    const { store, user } = renderWithStore({
      ui: (
        <dialog open>
          <AccountMenuButton placement="above" />
        </dialog>
      )
    });

    act(() => {
      store.dispatch(sessionChecked(TEST_USER));
    });
    await user.click(screen.getByRole('button', { name: AVATAR_NAME }));

    expect(fireEvent.keyDown(getItems()[0], { key: 'Escape' })).toBe(false);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByRole('dialog')).toHaveAttribute('open');
  });

  it('closes with Tab, which goes on to what follows', async () => {
    const { avatar, user } = renderSignedIn();

    await user.click(avatar);
    await user.tab();

    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByRole('button', { name: 'Après' })).toHaveFocus();
  });

  it('closes with a press anywhere else, and keeps it open for a press inside', async () => {
    const { avatar, user } = renderSignedIn();

    await user.click(avatar);
    fireEvent.pointerDown(screen.getByRole('menu'));
    expect(screen.getByRole('menu')).toBeInTheDocument();

    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('leads « Mon compte » to /compte', async () => {
    const { avatar, user } = renderSignedIn();

    await user.click(avatar);

    expect(screen.getByRole('menuitem', { name: 'Mon compte' })).toHaveAttribute('href', '/compte');
  });

  it('opens the Settings panel on the shortcuts, the focus back on the avatar', async () => {
    const { avatar, user, store } = renderSignedIn();

    await user.click(avatar);
    await user.click(screen.getByRole('menuitem', { name: 'Raccourcis clavier' }));

    expect(store.getState().settings.openSection).toBe('shortcuts');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(avatar).toHaveFocus();
  });

  it('signs out with « Se déconnecter », which removes the avatar', async () => {
    const send = stubAcceptingWorker();
    const { avatar, user, store } = renderSignedIn();

    await user.click(avatar);
    await user.click(screen.getByRole('menuitem', { name: 'Se déconnecter' }));

    await waitFor(() => expect(store.getState().account.status).toBe('signedOut'));
    expect(send).toHaveBeenCalledWith('/api/auth/sign-out', expect.anything());
    expect(screen.queryByRole('button', { name: AVATAR_NAME })).toBeNull();
  });
});
