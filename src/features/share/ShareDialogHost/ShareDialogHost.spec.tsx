import { act, screen } from '@testing-library/react';

import { prepareLazyChunk, renderWithStore } from '../../../app/testUtils';
import { createTestEntry } from '../../history/testUtils';
import { selectShownToast } from '../../toast/toastSlice';
import { openShareDialog } from '../shareSlice';
import { ShareDialogHost } from './ShareDialogHost';

prepareLazyChunk(() => import('../shareCode'));

/** Whether the chunk of the dialog fails to load, as offline or after a deploy. */
const chunk = vi.hoisted(() => ({ fails: false }));

vi.mock('../ShareDialog', async importOriginal => {
  const original = await importOriginal<typeof import('../ShareDialog')>();
  const { lazy } = await import('react');
  const failing = lazy(() =>
    Promise.reject(new Error('Failed to fetch dynamically imported module'))
  );

  return {
    ...original,
    get LazyShareDialog() {
      return chunk.fails ? failing : original.LazyShareDialog;
    }
  };
});

describe('ShareDialogHost', () => {
  afterEach(() => {
    chunk.fails = false;
    vi.restoreAllMocks();
  });

  it('renders nothing while no calculation is shared', () => {
    const { container } = renderWithStore({ ui: <ShareDialogHost /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('loads the Share dialog of the calculation shared', async () => {
    const entry = createTestEntry();
    const { store } = renderWithStore({ ui: <ShareDialogHost />, entries: [entry] });

    act(() => {
      store.dispatch(openShareDialog(entry.id));
    });
    // The dialog loads its code on demand, which can take over a second on a loaded machine: wait
    // for that load, after which act lets React render the dialog and run the effect that opens it.
    await act(() => vi.dynamicImportSettled());

    expect(screen.getByRole('dialog', { name: 'Partager ce calcul' })).toBeVisible();
  });

  it('closes, and says « Partage indisponible » with « Recharger », when the dialog fails to load', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    chunk.fails = true;
    const entry = createTestEntry();
    const { store, container } = renderWithStore({ ui: <ShareDialogHost />, entries: [entry] });

    act(() => {
      store.dispatch(openShareDialog(entry.id));
    });

    await vi.waitFor(() => expect(store.getState().share.sharedEntryId).toBeNull());
    expect(selectShownToast(store.getState())).toMatchObject({
      message: 'Partage indisponible',
      tone: 'error',
      action: { label: 'Recharger' }
    });
    expect(container).toBeEmptyDOMElement();
  });
});
