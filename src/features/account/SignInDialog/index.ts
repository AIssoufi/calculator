import { lazy } from 'react';

/** The sign-in dialog, loaded on demand the first time it opens. */
export const LazySignInDialog = lazy(() =>
  import('./SignInDialog').then(module => ({ default: module.SignInDialog }))
);
