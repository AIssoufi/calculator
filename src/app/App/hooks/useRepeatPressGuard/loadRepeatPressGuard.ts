import type { guardRepeatPresses } from './guardRepeatPresses';

/**
 * Loads the guard of the repeated presses, a chunk of its own that `import()` fetches after the
 * first render, so that the main script stays within its budget.
 *
 * @returns The function that starts the guard.
 */
export const loadRepeatPressGuard = async (): Promise<typeof guardRepeatPresses> => {
  const module = await import('./guardRepeatPresses');

  return module.guardRepeatPresses;
};
