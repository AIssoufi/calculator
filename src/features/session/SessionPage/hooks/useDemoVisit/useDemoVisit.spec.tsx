import { act, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithStore } from '../../../../../app/testUtils';
import { InviteButton } from '../../../InviteButton';
import { useDemoVisit } from './useDemoVisit';

/** A page that opens the demonstration, and leaves it. */
function Probe() {
  const { isOpen, open, leave } = useDemoVisit();

  return isOpen ? (
    <button type="button" onClick={leave}>
      Quitter
    </button>
  ) : (
    <>
      <InviteButton />
      <button type="button" onClick={open}>
        Ouvrir
      </button>
    </>
  );
}

/** The button that takes the focus once the demonstration is left. */
const getInviteButton = () => screen.getByRole('button', { name: 'Calculer à plusieurs' });

describe('useDemoVisit', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is closed at first, and takes no focus', () => {
    renderWithStore({ ui: <Probe /> });

    expect(getInviteButton()).not.toHaveFocus();
  });

  it('opens on an entry of its own at the same address, and goes back to leave', async () => {
    const back = vi.spyOn(window.history, 'back');
    const { user } = renderWithStore({ ui: <Probe /> });
    const { length } = window.history;

    await user.click(screen.getByRole('button', { name: 'Ouvrir' }));

    expect(window.history).toHaveLength(length + 1);
    expect(window.location.pathname).toBe('/');

    await user.click(screen.getByRole('button', { name: 'Quitter' }));

    expect(back).toHaveBeenCalledOnce();
    expect(getInviteButton()).toHaveFocus();
  });

  it('closes at the Back button of the browser, without going back twice', async () => {
    const { user } = renderWithStore({ ui: <Probe /> });

    await user.click(screen.getByRole('button', { name: 'Ouvrir' }));

    const back = vi.spyOn(window.history, 'back');

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    await waitFor(() => expect(getInviteButton()).toHaveFocus());
    expect(back).not.toHaveBeenCalled();
  });

  it('listens to the browser only while it is open', async () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    const { user, unmount } = renderWithStore({ ui: <Probe /> });

    await user.click(screen.getByRole('button', { name: 'Ouvrir' }));
    unmount();

    expect(remove).toHaveBeenCalledWith('popstate', expect.any(Function));
  });
});
