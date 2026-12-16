// The engines of the page, which the `Effects` component creates on its canvases and the listeners
// of the store play the effects on. The store holds no canvas: only this module knows them.
import type { EffectsRuntime } from './engine/types';

let currentRuntime: EffectsRuntime | null = null;

/** What waits for the engines of the page, until they are registered. */
let pendingWaiters: ((runtime: EffectsRuntime) => void)[] = [];

/**
 * Makes the engines of the page known to the listeners, and to what waits for them.
 *
 * @param runtime - The engines and the tokens they read.
 */
export const setEffectsRuntime = (runtime: EffectsRuntime): void => {
  const waiters = pendingWaiters;

  currentRuntime = runtime;
  pendingWaiters = [];

  for (const resolve of waiters) {
    resolve(runtime);
  }
};

/**
 * Waits for the engines of the page: at once when they are registered, else until the particle
 * engine, which loads after the first render, registers them. It never resolves when the engine
 * fails to load, as offline, nor without canvases, as in the tests of the store.
 *
 * @returns The engines of the page.
 */
export const waitForEffectsRuntime = (): Promise<EffectsRuntime> =>
  currentRuntime
    ? Promise.resolve(currentRuntime)
    : new Promise(resolve => {
        pendingWaiters.push(resolve);
      });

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
