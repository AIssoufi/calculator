import { lazy } from 'react';

/**
 * The page of a shared session, loaded on demand only at an invitation link, `/s/<id>`, with the
 * client of the sessions, so that the main script of the solo calculator holds none of it
 * (decision 0019).
 */
export const LazySessionPage = lazy(() =>
  import('../sessionCode').then(module => ({ default: module.SessionPage }))
);
