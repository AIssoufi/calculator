import { lazy } from 'react';

/**
 * The card of a shared calculation, loaded on demand only when the address carries one, with the
 * code that reads the link and replays it, so that the main script stays light.
 */
export const LazySharedCard = lazy(() =>
  import('./SharedCard').then(module => ({ default: module.SharedCard }))
);
