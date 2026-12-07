import { lazy } from 'react';

/**
 * The history, in the panel or in the sheet, loaded on demand the first time it shows, so that the
 * main script of the page stays light (journal J80).
 */
export const LazyHistoryContent = lazy(() => import('./HistoryContent'));
