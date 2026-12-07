import { lazy } from 'react';

/**
 * The Share dialog, loaded on demand the first time a calculation is shared. It shares its chunk
 * with the card of a shared calculation (`shareCode.ts`).
 */
export const LazyShareDialog = lazy(() =>
  import('../shareCode').then(module => ({ default: module.ShareDialog }))
);
