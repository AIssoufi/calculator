import type { RegisterServiceWorkerParams } from './registerServiceWorker';

/**
 * Loads the registration of the service worker, a chunk of its own that `import()` fetches only
 * then, and registers the worker, so that the main script stays within the budget of the redesign
 * (decision 0019). It never throws: a chunk that does not load, offline or after a deployment,
 * leaves the app working online until the next visit, silently, as the particle engine does. The
 * main script imports nothing else of `src/features/offline/`, which stays in that chunk.
 *
 * @param params - The APIs of the browser, and the URL of the worker, as
 * {@link registerServiceWorker} takes them.
 * @returns Whether the browser registered the worker.
 * @example
 * window.addEventListener('load', () => {
 *   void loadAndRegisterServiceWorker({
 *     navigator,
 *     trustedTypes: window.trustedTypes
 *   });
 * });
 */
export const loadAndRegisterServiceWorker = (
  params?: RegisterServiceWorkerParams
): Promise<boolean> =>
  import('./registerServiceWorker').then(
    module => module.registerServiceWorker(params),
    () => false
  );
