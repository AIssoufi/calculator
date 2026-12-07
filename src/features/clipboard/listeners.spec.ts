import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';

import toastReducer from '../toast/toastSlice';
import { copyText } from './actions';
import { addClipboardListeners, type ClipboardListenerState } from './listeners';
import type { ClipboardWriter } from './types';

/** Parameters of {@link setup}. */
interface SetupParams {
  /** Clipboard the texts are copied to. */
  clipboard?: ClipboardWriter | null;
}

/** Creates a store whose listener copies the texts and shows their toasts. */
const setup = ({ clipboard = null }: SetupParams = {}) => {
  const listenerMiddleware = createListenerMiddleware<ClipboardListenerState>();
  const removeListeners = addClipboardListeners({
    startListening: listenerMiddleware.startListening,
    clipboard
  });
  const store = configureStore({
    reducer: { toast: toastReducer },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware().prepend(listenerMiddleware.middleware)
  });

  return { store, removeListeners };
};

/** The link of the Share mockup, as « Copier le lien » copies it. */
const VAT_LINK = 'https://calculator.issoufi.fr/?c=1250x12%25&n=TVA+facture+Dupont';

describe('addClipboardListeners', () => {
  it('copies the text during the dispatch, then shows its toast', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const { store } = setup({ clipboard: { writeText } });

    store.dispatch(copyText({ text: VAT_LINK, message: 'Lien copié' }));

    // The browser only lets a page write the clipboard during the press that asked for it.
    expect(writeText).toHaveBeenCalledWith(VAT_LINK);
    await vi.waitFor(() => expect(store.getState().toast.shown?.message).toBe('Lien copié'));
  });

  it('copies an empty text as it is', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const { store } = setup({ clipboard: { writeText } });

    store.dispatch(copyText({ text: '', message: 'Copié' }));

    expect(writeText).toHaveBeenCalledWith('');
    await vi.waitFor(() => expect(store.getState().toast.shown?.message).toBe('Copié'));
  });

  it('shows « Copie impossible » when the browser refuses the copy', async () => {
    const writeText = vi.fn(() => Promise.reject(new DOMException('Denied', 'NotAllowedError')));
    const { store } = setup({ clipboard: { writeText } });

    store.dispatch(copyText({ text: '150', message: 'Copié' }));

    await vi.waitFor(() =>
      expect(store.getState().toast.shown).toMatchObject({
        message: 'Copie impossible',
        tone: 'error'
      })
    );
  });

  it('shows « Copie impossible » when the clipboard throws at once', async () => {
    const writeText = vi.fn(() => {
      throw new TypeError('Illegal invocation');
    });
    const { store } = setup({ clipboard: { writeText } });

    store.dispatch(copyText({ text: '150', message: 'Copié' }));

    await vi.waitFor(() => expect(store.getState().toast.shown?.message).toBe('Copie impossible'));
  });

  it('shows « Copie impossible » without clipboard', async () => {
    const { store } = setup({ clipboard: null });

    store.dispatch(copyText({ text: '150', message: 'Copié' }));

    await vi.waitFor(() => expect(store.getState().toast.shown?.message).toBe('Copie impossible'));
  });

  it('stops listening once removed', () => {
    const writeText = vi.fn(() => Promise.resolve());
    const { store, removeListeners } = setup({ clipboard: { writeText } });

    removeListeners();
    store.dispatch(copyText({ text: VAT_LINK, message: 'Lien copié' }));

    expect(writeText).not.toHaveBeenCalled();
    expect(store.getState().toast.shown).toBeNull();
  });
});
