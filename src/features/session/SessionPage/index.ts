import { lazy } from 'react';

/**
 * Loads the chunk of the shared sessions, which the main script holds none of (decision 0019): the
 * page of a session and the client it drives.
 *
 * @returns The module of the chunk, or a rejection when it cannot load, offline or after a deploy.
 */
export const loadSessionCode = () => import('../sessionCode');

/** The module of the chunk of the shared sessions. */
export type SessionCode = Awaited<ReturnType<typeof loadSessionCode>>;

/**
 * The page of a shared session, loaded on demand only at an invitation link, `/s/<id>`, with the
 * client of the sessions, so that the main script of the solo calculator holds none of it
 * (decision 0019).
 */
export const LazySessionPage = lazy(() =>
  loadSessionCode().then(module => ({ default: module.SessionPage }))
);
