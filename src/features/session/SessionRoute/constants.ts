/**
 * The path of an invitation to a shared session, `/s/<id>` (decision 0016), as the Worker answers
 * it with the page of the app (`APP_ROUTE_PATTERNS` of `worker/constants.ts`). The session page
 * checks the identifier itself, so that the main script holds nothing more than this test.
 */
export const SESSION_PATH_PATTERN = /^\/s\/[^/]+$/;

/**
 * Toast once the code of the sessions fails to load, offline or after a deploy, with « Recharger »,
 * as the history, the Share dialog and the Settings panel say it: the calculator shows alone.
 */
export const SESSION_UNAVAILABLE_TOAST = 'Session indisponible';
