import { lazy } from 'react';

/** « Mon compte », loaded on demand at `/compte`: the calculator never loads it. */
export const LazyAccountPage = lazy(() =>
  import('./AccountPage').then(module => ({ default: module.AccountPage }))
);
