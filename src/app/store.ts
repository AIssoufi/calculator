import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';

import calculatorReducer from '../features/calculator/calculatorSlice';
import effectsReducer from '../features/effects/effectsSlice';
import { addEffectsListeners, type EffectsListenerState } from '../features/effects/listeners';
import historyReducer, { createHistoryState } from '../features/history/historySlice';
import { addHistoryListeners, type HistoryListenerState } from '../features/history/listeners';
import { followOtherTabs } from '../features/history/otherTabs';
import type { HistoryStorage } from '../features/history/types';
import { getLocalStorage, readHistory } from '../features/history/utils/storage';

/** Parameters of {@link setupStore}. */
interface SetupStoreParams {
  /**
   * Storage the history is read from and written to; without one, the history starts empty and
   * stays in memory, as in the tests. @default null
   */
  storage?: HistoryStorage | null;
}

/**
 * Creates a store holding the calculator, the setting of the effects and the history, with its own
 * listener middleware, which plays the effects of each key action, records each calculation and
 * writes the history to the storage (decision 0019). The app uses the single `store` below; each
 * test creates its own, so no state leaks between tests.
 *
 * @returns A new store, typed with the state and the actions of its slices.
 */
export const setupStore = ({ storage = null }: SetupStoreParams = {}) => {
  const listenerMiddleware = createListenerMiddleware<
    EffectsListenerState & HistoryListenerState
  >();

  addEffectsListeners(listenerMiddleware.startListening);
  addHistoryListeners({ startListening: listenerMiddleware.startListening, storage });

  return configureStore({
    reducer: {
      calculator: calculatorReducer,
      effects: effectsReducer,
      history: historyReducer
    },
    preloadedState: {
      history: createHistoryState(readHistory({ storage, now: Date.now() }))
    },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware().prepend(listenerMiddleware.middleware)
  });
};

/** Local storage of the browser, or `null` when it refuses it. */
const browserStorage = getLocalStorage();

/** Store of the app, which `index.tsx` provides to the components, with the local storage. */
export const store = setupStore({ storage: browserStorage });

if (browserStorage) {
  followOtherTabs({ target: window, storage: browserStorage, dispatch: store.dispatch });
}
