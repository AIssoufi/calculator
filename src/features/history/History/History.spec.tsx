import { act, screen } from '@testing-library/react';

import { prepareLazyChunk, renderWithStore } from '../../../app/testUtils';
import { stubMatchMedia } from '../../effects/testUtils';
import { Toast } from '../../toast/Toast';
import { createTestEntry } from '../testUtils';
import { openExplanation, openHistorySheet, toggleHistoryPanel } from '../viewSlice';
import { History } from './History';

prepareLazyChunk(async () => {
  await import('../HistorySheet/HistorySheet');
  await import('../HistoryContent/HistoryContent');
  await import('../../explanation/chunk');
});

/** Whether the chunk of the sheet fails to load, as offline or after a deploy. */
const chunk = vi.hoisted(() => ({ fails: false }));

vi.mock('../HistorySheet', async importOriginal => {
  const original = await importOriginal<typeof import('../HistorySheet')>();
  const { lazy } = await import('react');
  const failing = lazy(() =>
    Promise.reject(new Error('Failed to fetch dynamically imported module'))
  );

  return {
    ...original,
    get LazyHistorySheet() {
      return chunk.fails ? failing : original.LazyHistorySheet;
    }
  };
});

describe('History', () => {
  afterEach(() => {
    chunk.fails = false;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('closes a sheet that fails to load, and says « Historique indisponible · Recharger » (Q48)', async () => {
    // React reports each error it catches on the console.
    vi.spyOn(console, 'error').mockImplementation(() => {});
    stubMatchMedia(false);
    chunk.fails = true;
    const { store } = renderWithStore({
      ui: (
        <>
          <History />
          <Toast />
        </>
      )
    });

    act(() => {
      store.dispatch(openHistorySheet());
    });

    expect((await screen.findByText('Historique indisponible')).closest('.e-toast')).toHaveClass(
      'e-toast--error'
    );
    expect(screen.getByRole('button', { name: 'Recharger' })).toBeVisible();
    expect(store.getState().historyView.isSheetOpen).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the panel, open by default, where the history is a panel (J14)', async () => {
    stubMatchMedia(true);
    renderWithStore({ ui: <History />, entries: [createTestEntry()] });

    expect(screen.getByRole('complementary', { name: 'Historique' })).toBeInTheDocument();
    // The content of the panel loads its code on demand, which can take over a second on a loaded
    // machine: wait for that load, after which act lets React render the content.
    await act(() => vi.dynamicImportSettled());

    expect(screen.getByRole('heading', { level: 2, name: 'Historique 1' })).toBeVisible();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the panel it is given in place of the history panel, while it is open', () => {
    stubMatchMedia(true);
    const panel = <aside aria-label="Historique de la session" />;
    const { store } = renderWithStore({ ui: <History panel={panel} /> });

    expect(screen.getByRole('complementary')).toHaveAccessibleName('Historique de la session');

    act(() => {
      store.dispatch(toggleHistoryPanel());
    });

    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it('keeps the sheet of the history on a narrow screen, whatever panel it is given', async () => {
    stubMatchMedia(false);
    const panel = <aside aria-label="Historique de la session" />;
    const { store } = renderWithStore({ ui: <History panel={panel} /> });

    act(() => {
      store.dispatch(openHistorySheet());
    });
    await act(() => vi.dynamicImportSettled());

    expect(screen.getByRole('dialog', { name: 'Historique' })).toBeInTheDocument();
    expect(screen.queryByRole('complementary')).toBeNull();
  });

  it.each([
    { place: 'the panel', isWide: true, role: 'complementary' },
    { place: 'the sheet', isWide: false, role: 'dialog' }
  ])(
    'gives the place of $place to the explanation while it is open (#413)',
    async ({ isWide, role }) => {
      stubMatchMedia(isWide);
      const { store } = renderWithStore({ ui: <History /> });

      act(() => {
        store.dispatch(openExplanation({ terms: [], takesFocus: true }));
      });
      await act(() => vi.dynamicImportSettled());

      expect(screen.getByRole(role)).toHaveAccessibleName('De gauche à droite');
    }
  );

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
    // The sheet loads its code on demand the first time it opens: wait for that load.
    await act(() => vi.dynamicImportSettled());

    expect(screen.getByRole('dialog', { name: 'Historique' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fermer' })).toBeVisible();
  });

  it('closes a sheet left open once the window grows to the panel', async () => {
    const query = stubMatchMedia(false);
    const { store } = renderWithStore({ ui: <History /> });

    act(() => {
      store.dispatch(openHistorySheet());
    });
    await act(() => vi.dynamicImportSettled());
    expect(screen.getByRole('dialog', { name: 'Historique' })).toBeInTheDocument();

    act(() => query.change(true));

    expect(store.getState().historyView.isSheetOpen).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('complementary', { name: 'Historique' })).toBeInTheDocument();
  });
});
