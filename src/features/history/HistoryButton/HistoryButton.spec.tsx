import { screen } from '@testing-library/react';

import { renderWithStore } from '../../../app/testUtils';
import { stubMatchMedia } from '../../effects/testUtils';
import { HistoryButton } from './HistoryButton';

describe('HistoryButton', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('closes the open panel where the history is a panel, then opens it again', async () => {
    stubMatchMedia(true);
    const { store, user } = renderWithStore({ ui: <HistoryButton /> });
    const button = screen.getByRole('button', { name: 'Historique' });

    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveClass('is-active');

    await user.click(button);

    expect(store.getState().historyView.isPanelOpen).toBe(false);
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(button).not.toHaveClass('is-active');

    await user.click(button);

    expect(store.getState().historyView.isPanelOpen).toBe(true);
  });

  it('opens the sheet elsewhere, whatever the panel', async () => {
    stubMatchMedia(false);
    const { store, user } = renderWithStore({ ui: <HistoryButton /> });
    const button = screen.getByRole('button', { name: 'Historique' });

    expect(button).toHaveAttribute('aria-pressed', 'false');

    await user.click(button);

    expect(store.getState().historyView).toMatchObject({ isPanelOpen: true, isSheetOpen: true });
    expect(button).toHaveAttribute('aria-pressed', 'true');
  });

  it('leaves the sheet open at a second press, which comes while the sheet still loads', async () => {
    stubMatchMedia(false);
    const { store, user } = renderWithStore({ ui: <HistoryButton /> });

    await user.dblClick(screen.getByRole('button', { name: 'Historique' }));

    expect(store.getState().historyView.isSheetOpen).toBe(true);
  });

  it('names its icon by its label, and its shortcut H in its tooltip, the icon hidden', () => {
    renderWithStore({ ui: <HistoryButton /> });
    const button = screen.getByRole('button', { name: 'Historique' });

    expect(button).toHaveAttribute('title', 'Historique  H');
    expect(button).toHaveAttribute('aria-keyshortcuts', 'H');
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
