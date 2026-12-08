import { REGISTRATION_FAILED_WARNING, SERVICE_WORKER_PATH } from './constants';
import type { ServiceWorkerNavigator, TrustedTypePolicyFactory } from './types';
import { createScriptUrl } from './utils';

/**
 * Absolute URL of the service worker. The build puts this module in the script of the app, in
 * `assets/`, so the worker resolves to the root of the site, whatever the path of the page.
 */
const SERVICE_WORKER_URL = new URL(SERVICE_WORKER_PATH, import.meta.url).href;

/** Parameters of {@link registerServiceWorker}. */
export interface RegisterServiceWorkerParams {
  /** The navigator of the browser, which gives its service workers. */
  navigator?: ServiceWorkerNavigator;
  /** The Trusted Types API of the browser, `window.trustedTypes`; missing where not supported. */
  trustedTypes?: TrustedTypePolicyFactory;
  /**
   * Absolute URL of the service worker.
   *
   * @default the `sw.js` at the root of the build
   */
  scriptUrl?: string;
}

/**
 * Registers the service worker of the build, which caches the app so that it opens offline and
 * replaces its cache on each new deployment (`scripts/service-worker/`). It never throws: where
 * the browser has no service workers, refuses to give them, or refuses this one, the app still
 * works online, with a warning in the console for a refusal.
 *
 * @param params - The APIs of the browser, and the URL of the worker.
 * @returns Whether the browser registered the worker.
 * @example
 * window.addEventListener('load', () => {
 *   void registerServiceWorker({
 *     navigator,
 *     trustedTypes: window.trustedTypes
 *   });
 * });
 */
export const registerServiceWorker = async ({
  navigator: browserNavigator,
  trustedTypes,
  scriptUrl = SERVICE_WORKER_URL
}: RegisterServiceWorkerParams = {}): Promise<boolean> => {
  try {
    const container = browserNavigator?.serviceWorker;

    if (!container) {
      return false;
    }

    await container.register(createScriptUrl({ trustedTypes, scriptUrl }));

    return true;
  } catch (error) {
    console.warn(REGISTRATION_FAILED_WARNING, error);

    return false;
  }
};
