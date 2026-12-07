import type { createEffectsRuntime } from '../../../createEffectsRuntime';

/**
 * Loads the particle engine, a chunk of its own that `import()` fetches after the first render, so
 * that the main script stays within its budget: the page shows and computes before the dust
 * starts. The browser keeps a failed load, offline or after a deployment, until the next reload.
 *
 * @returns The function that creates the engines of the page.
 */
export const loadEffectsRuntime = async (): Promise<typeof createEffectsRuntime> => {
  const module = await import('../../../createEffectsRuntime');

  return module.createEffectsRuntime;
};
