/**
 * Path of the service worker from the script of the app. The build puts the scripts in `assets/`
 * and the worker at its root, next to `index.html` (`scripts/service-worker/`), so the worker
 * controls every page of the site, whatever the path of the page.
 */
export const SERVICE_WORKER_PATH = '../sw.js';

/**
 * Name of the Trusted Types policy that turns the URL of the service worker into a script URL,
 * which the Content-Security-Policy of `public/_headers` requires of `register`.
 */
export const SCRIPT_URL_POLICY_NAME = 'service-worker';

/** Warning of the console when the browser refuses the service worker. */
export const REGISTRATION_FAILED_WARNING =
  'The service worker could not be registered: the app works online only.';
