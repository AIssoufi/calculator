import { SESSION_PATH_PATTERN } from './constants';

/**
 * Tells whether a path of the site is an invitation to a shared session, `/s/<id>`, whatever its
 * identifier, which the session page checks.
 *
 * @param pathname - The path of the page, such as `location.pathname`.
 * @returns `true` for `/s/` followed by one segment.
 * @example
 * isSessionPath('/s/q7Hk2Lm9Xa4TbN8vRc3PwE'); // true
 * isSessionPath('/s/'); // false
 */
export const isSessionPath = (pathname: string): boolean => SESSION_PATH_PATTERN.test(pathname);
