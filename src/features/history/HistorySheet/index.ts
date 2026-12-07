import { createRetryingLazy } from '../../../components/LazyChunk';

/**
 * The sheet of the history, loaded on demand the first time it opens, with the history inside, so
 * that the main script of the page stays light (journal J80).
 */
export const LazyHistorySheet = createRetryingLazy(() =>
  import('./HistorySheet').then(module => ({ default: module.HistorySheet }))
);
