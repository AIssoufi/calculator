import { lazy } from 'react';

/**
 * The sheet of the history, loaded on demand the first time it opens, with the history inside, so
 * that the main script of the page stays light (journal J80).
 */
export const LazyHistorySheet = lazy(() =>
  import('./HistorySheet').then(module => ({ default: module.HistorySheet }))
);
