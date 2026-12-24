import { useEffect } from 'react';

import { loadRepeatPressGuard } from './loadRepeatPressGuard';

/** The function that starts the guard, once its chunk is loaded. */
type GuardRepeatPresses = Awaited<ReturnType<typeof loadRepeatPressGuard>>;

/**
 * Loads the guard that ignores, on the whole page, the second press of a double press that has just
 * closed or opened a screen (`guardRepeatPresses`), starts it once it is loaded, and stops it at
 * unmount. Call it once, above all pages.
 *
 * @example useRepeatPressGuard();
 */
export const useRepeatPressGuard = () => {
  useEffect(() => {
    let stopGuarding: (() => void) | null = null;
    let isUnmounted = false;

    const start = (guardRepeatPresses: GuardRepeatPresses) => {
      if (!isUnmounted) {
        stopGuarding = guardRepeatPresses();
      }
    };

    // A chunk that does not load leaves the app working, every press then having its effect.
    const giveUp = () => {};

    loadRepeatPressGuard().then(start, giveUp);

    return () => {
      isUnmounted = true;
      stopGuarding?.();
    };
  }, []);
};
