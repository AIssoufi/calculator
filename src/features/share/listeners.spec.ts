import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';

import { reloadPage } from '../history/actions';
import type { HistoryClipboard } from '../history/uiListeners';
import toastReducer from '../toast/toastSlice';
import { addShareListeners, type ShareListenerState } from './listeners';
import shareReducer, {
  copyShareContent,
  openShareDialog,
  reportShareUnavailable,
  selectSharedEntryId
} from './shareSlice';

/** Parameters of {@link setup}. */
interface SetupParams {
  /** Clipboard the texts are copied to. */
  clipboard?: HistoryClipboard | null;
}

/** Creates a store whose listeners copy the texts of the Share dialog and show its toasts. */
const setup = ({ clipboard = null }: SetupParams = {}) => {
  const listenerMiddleware = createListenerMiddleware<ShareListenerState>();
  const removeListeners = addShareListeners({
    startListening: listenerMiddleware.startListening,
    clipboard
  });
  const store = configureStore({
    reducer: { share: shareReducer, toast: toastReducer },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware().prepend(listenerMiddleware.middleware)
  });

  return { store, removeListeners };
};

/** The link of the Share mockup, as « Copier le lien » copies it. */
const VAT_LINK = 'https://calculator.issoufi.fr/?c=1250x12%25&n=TVA+facture+Dupont';

describe('addShareListeners', () => {
  it('copies the link, then shows « Lien copié »', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const { store } = setup({ clipboard: { writeText } });

    store.dispatch(copyShareContent({ text: VAT_LINK, message: 'Lien copié' }));

    expect(writeText).toHaveBeenCalledWith(VAT_LINK);
    await vi.waitFor(() => expect(store.getState().toast.shown?.message).toBe('Lien copié'));
  });

  it('shows « Copie impossible » when the browser refuses the copy', async () => {
    const writeText = vi.fn(() => Promise.reject(new DOMException('Denied', 'NotAllowedError')));
    const { store } = setup({ clipboard: { writeText } });

    store.dispatch(copyShareContent({ text: VAT_LINK, message: 'Lien copié' }));

    await vi.waitFor(() =>
      expect(store.getState().toast.shown).toMatchObject({
        message: 'Copie impossible',
        tone: 'error'
      })
    );
  });

  it('shows « Copie impossible » without clipboard', async () => {
    const { store } = setup({ clipboard: null });

    store.dispatch(copyShareContent({ text: 'TVA', message: 'Copié' }));

    await vi.waitFor(() => expect(store.getState().toast.shown?.message).toBe('Copie impossible'));
  });

  it('closes a dialog that fails to load, and offers to reload the page', () => {
    const { store } = setup();

    store.dispatch(openShareDialog('entry-1'));
    store.dispatch(reportShareUnavailable());

    expect(selectSharedEntryId(store.getState())).toBeNull();
    expect(store.getState().toast.shown).toMatchObject({
      message: 'Partage indisponible',
      tone: 'error',
      action: { label: 'Recharger', dispatched: reloadPage() }
    });
  });

  it('stops listening once removed', () => {
    const writeText = vi.fn(() => Promise.resolve());
    const { store, removeListeners } = setup({ clipboard: { writeText } });

    removeListeners();
    store.dispatch(copyShareContent({ text: VAT_LINK, message: 'Lien copié' }));

    expect(writeText).not.toHaveBeenCalled();
  });
});
