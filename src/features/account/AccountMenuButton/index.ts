import { lazy } from 'react';

/**
 * The avatar and the account menu, loaded on demand once the Worker says the user signed in: a
 * visitor never loads them.
 */
export const LazyAccountMenuButton = lazy(() =>
  import('./AccountMenuButton').then(module => ({ default: module.AccountMenuButton }))
);
