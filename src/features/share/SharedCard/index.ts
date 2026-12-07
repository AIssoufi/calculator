import { lazy } from 'react';

/**
 * The card of a shared calculation, loaded on demand only when the address carries one, with the
 * code that reads the link and replays it, so that the main script stays light. It shares its
 * chunk with the Share dialog (`shareCode.ts`).
 */
export const LazySharedCard = lazy(() =>
  import('../shareCode').then(module => ({ default: module.SharedCard }))
);
