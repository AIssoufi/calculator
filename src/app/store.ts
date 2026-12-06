import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';

import calculatorReducer from '../features/calculator/calculatorSlice';
import effectsReducer from '../features/effects/effectsSlice';
import { addEffectsListeners, type EffectsListenerState } from '../features/effects/listeners';

/**
 * Creates a store holding the calculator and the setting of the effects at their initial values,
 * with its own listener middleware, which plays the effects of each key action (decision 0019).
 * The app uses the single `store` below; each test creates its own, so no state leaks between tests.
 *
 * @returns A new store, typed with the state and the actions of its slices.
 */
export const setupStore = () => {
  const listenerMiddleware = createListenerMiddleware<EffectsListenerState>();

  addEffectsListeners(listenerMiddleware.startListening);

  return configureStore({
    reducer: {
      calculator: calculatorReducer,
      effects: effectsReducer
    },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware().prepend(listenerMiddleware.middleware)
  });
};

/** Store of the app, which `index.tsx` provides to the components. */
export const store = setupStore();
