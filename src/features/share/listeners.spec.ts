import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';

import { reloadPage } from '../history/actions';
import toastReducer from '../toast/toastSlice';
import { addShareListeners, type ShareListenerState } from './listeners';
import shareReducer, {
  openShareDialog,
  reportShareUnavailable,
  selectSharedEntryId
} from './shareSlice';

/** Creates a store whose listener closes the Share dialog that fails to load and says so. */
const setup = () => {
  const listenerMiddleware = createListenerMiddleware<ShareListenerState>();
  const removeListeners = addShareListeners({ startListening: listenerMiddleware.startListening });
  const store = configureStore({
    reducer: { share: shareReducer, toast: toastReducer },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware().prepend(listenerMiddleware.middleware)
  });

  return { store, removeListeners };
};

describe('addShareListeners', () => {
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

  it('says so even when no dialog was open', () => {
    const { store } = setup();

    store.dispatch(reportShareUnavailable());

    expect(selectSharedEntryId(store.getState())).toBeNull();
    expect(store.getState().toast.shown?.message).toBe('Partage indisponible');
  });

  it('stops listening once removed', () => {
    const { store, removeListeners } = setup();

    removeListeners();
    store.dispatch(openShareDialog('entry-1'));
    store.dispatch(reportShareUnavailable());

    expect(store.getState().toast.shown).toBeNull();
  });
});
