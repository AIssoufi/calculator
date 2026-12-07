import { act, screen } from '@testing-library/react';

import { renderWithStore } from '../../../app/testUtils';
import { stubMatchMedia } from '../../effects/testUtils';
import { createTestEntry } from '../testUtils';
import { openHistorySheet, toggleHistoryPanel } from '../viewSlice';
import { History } from './History';

describe('History', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the panel, open by default, where the history is a panel (J14)', async () => {
    stubMatchMedia(true);
    renderWithStore({ ui: <History />, entries: [createTestEntry()] });

    expect(screen.getByRole('complementary', { name: 'Historique' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 2, name: 'Historique 1' })).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('hides the panel once closed', () => {
    stubMatchMedia(true);
    const { store } = renderWithStore({ ui: <History /> });

    act(() => {
      store.dispatch(toggleHistoryPanel());
    });

    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('shows nothing elsewhere until the sheet opens, then the sheet', async () => {
    stubMatchMedia(false);
    const { store } = renderWithStore({ ui: <History /> });

    expect(screen.queryByRole('complementary')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();

    act(() => {
      store.dispatch(openHistorySheet());
    });

    expect(await screen.findByRole('dialog', { name: 'Historique' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fermer' })).toBeVisible();
  });

  it('closes a sheet left open once the window grows to the panel', async () => {
    const query = stubMatchMedia(false);
    const { store } = renderWithStore({ ui: <History /> });

    act(() => {
      store.dispatch(openHistorySheet());
    });
    await screen.findByRole('dialog');
    act(() => query.change(true));

    expect(store.getState().historyView.isSheetOpen).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('complementary', { name: 'Historique' })).toBeInTheDocument();
  });
});
