import { act, screen, within } from '@testing-library/react';

import { prepareLazyChunk, renderWithStore } from '../../../app/testUtils';
import { Toast } from '../../toast/Toast';
import { createTestEntry } from '../testUtils';
import { HistoryPanel } from './HistoryPanel';

prepareLazyChunk(() => import('../HistoryContent/HistoryContent'));

/** Whether the chunk of the content of the history fails to load, as offline or after a deploy. */
const chunk = vi.hoisted(() => ({ fails: false }));

vi.mock('../HistoryContent', async importOriginal => {
  const original = await importOriginal<typeof import('../HistoryContent')>();
  const { lazy } = await import('react');
  const failing = lazy(() =>
    Promise.reject(new Error('Failed to fetch dynamically imported module'))
  );

  return {
    ...original,
    get LazyHistoryContent() {
      return chunk.fails ? failing : original.LazyHistoryContent;
    }
  };
});

describe('HistoryPanel', () => {
  afterEach(() => {
    chunk.fails = false;
    vi.restoreAllMocks();
  });

  it('renders a complementary landmark named « Historique » at once', async () => {
    renderWithStore({ ui: <HistoryPanel /> });

    expect(screen.getByRole('complementary', { name: 'Historique' })).toBeInTheDocument();

    // The content loads its code on demand: let that load finish inside act, or React would render
    // the content outside it once the chunk resolves.
    await act(() => vi.dynamicImportSettled());
  });

  it('shows the history once its content loads, without « Fermer »', async () => {
    renderWithStore({ ui: <HistoryPanel />, entries: [createTestEntry({ note: 'Loyer' })] });
    const panel = screen.getByRole('complementary', { name: 'Historique' });
    // The content loads its code on demand, which can take over a second on a loaded machine: wait
    // for that load, after which act lets React render the content.
    await act(() => vi.dynamicImportSettled());

    expect(
      within(panel).getByRole('heading', { level: 2, name: 'Historique 1' })
    ).toBeInTheDocument();
    expect(within(panel).getByText('Loyer')).toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: 'Fermer' })).toBeNull();
  });

  it('says « Historique indisponible · Recharger » when its content fails to load (Q48)', async () => {
    // React reports each error it catches on the console.
    vi.spyOn(console, 'error').mockImplementation(() => {});
    chunk.fails = true;
    const reload = vi.fn();
    const { user } = renderWithStore({
      ui: (
        <>
          <HistoryPanel />
          <Toast />
        </>
      ),
      entries: [createTestEntry()],
      reload
    });

    expect((await screen.findByText('Historique indisponible')).closest('.e-toast')).toHaveClass(
      'e-toast--error'
    );
    expect(screen.getByRole('complementary', { name: 'Historique' })).toBeEmptyDOMElement();

    await user.click(screen.getByRole('button', { name: 'Recharger' }));

    expect(reload).toHaveBeenCalledOnce();
  });
});
