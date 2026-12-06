// The engines of the page, which the `Effects` component creates on its canvases and the listeners
// of the store play the effects on. The store holds no canvas: only this module knows them.
import type { EffectsRuntime } from './types';

let currentRuntime: EffectsRuntime | null = null;

/**
 * Makes the engines of the page known to the listeners.
 *
 * @param runtime - The engines and the tokens they read.
 */
export const setEffectsRuntime = (runtime: EffectsRuntime): void => {
  currentRuntime = runtime;
};

/**
 * Forgets the engines of the page, if they are still the ones known: under `StrictMode`, the
 * second mount may register its engines before the first unmount forgets its own.
 *
 * @param runtime - The engines to forget.
 */
export const clearEffectsRuntime = (runtime: EffectsRuntime): void => {
  if (currentRuntime === runtime) {
    currentRuntime = null;
  }
};

/**
 * Gives the engines of the page.
 *
 * @returns The engines, or `null` while no canvas is mounted, as in the tests of the store.
 */
export const getEffectsRuntime = (): EffectsRuntime | null => currentRuntime;
