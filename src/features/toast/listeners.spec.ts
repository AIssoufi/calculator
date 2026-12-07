import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';

import { addToastListeners, type ToastListenerState } from './listeners';
import toastReducer, { showToast } from './toastSlice';
import type { ShownToast } from './types';

/** Creates a store whose toasts last 2,200 ms, or 5,000 ms with an action. */
const setup = () => {
  const listenerMiddleware = createListenerMiddleware<ToastListenerState>();
  const removeListeners = addToastListeners({
    startListening: listenerMiddleware.startListening,
    readDuration: (toast: ShownToast) => (toast.action ? 5000 : 2200)
  });
  const store = configureStore({
    reducer: { toast: toastReducer },
    middleware: getDefault => getDefault().prepend(listenerMiddleware.middleware)
  });

  return { store, removeListeners };
};

describe('addToastListeners', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('hides a toast once its time is over, and not before', async () => {
    const { store } = setup();

    store.dispatch(showToast({ message: 'Copié' }));
    await vi.advanceTimersByTimeAsync(2199);

    expect(store.getState().toast.shown?.message).toBe('Copié');

    await vi.advanceTimersByTimeAsync(1);

    expect(store.getState().toast.shown).toBeNull();
  });

  it('keeps a toast with « Annuler » for its longer time', async () => {
    const { store } = setup();

    store.dispatch(
      showToast({
        message: 'Calcul supprimé',
        action: { label: 'Annuler', dispatched: { type: 'undo' } }
      })
    );
    await vi.advanceTimersByTimeAsync(4999);

    expect(store.getState().toast.shown).not.toBeNull();

    await vi.advanceTimersByTimeAsync(1);

    expect(store.getState().toast.shown).toBeNull();
  });

  it('restarts the time for a toast that replaces another', async () => {
    const { store } = setup();

    store.dispatch(showToast({ message: 'Copié' }));
    await vi.advanceTimersByTimeAsync(2000);
    store.dispatch(showToast({ message: 'Copié' }));
    await vi.advanceTimersByTimeAsync(2000);

    expect(store.getState().toast.shown).not.toBeNull();

    await vi.advanceTimersByTimeAsync(200);

    expect(store.getState().toast.shown).toBeNull();
  });

  it('hides nothing once the listener is removed', async () => {
    const { store, removeListeners } = setup();

    removeListeners();
    store.dispatch(showToast({ message: 'Copié' }));
    await vi.advanceTimersByTimeAsync(10_000);

    expect(store.getState().toast.shown).not.toBeNull();
  });
});
