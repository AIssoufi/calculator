import { lazy } from 'react';

import type { ChunkLoader, RetryingLazy } from './types';

/**
 * Makes a component loaded on demand, like `React.lazy`, whose load can be tried again: a lazy
 * component keeps its failure for good, so {@link RetryingLazy.retry} makes a new one, which the
 * stable {@link RetryingLazy.Component} renders from then on.
 *
 * @param load - Dynamic `import()` of the component.
 * @returns The component and the function that forgets a failed load.
 * @example const LazyPanel = createRetryingLazy(() => import('./Panel'));
 */
export const createRetryingLazy = (load: ChunkLoader): RetryingLazy => {
  let LoadedComponent = lazy(load);

  function RetryingComponent() {
    return <LoadedComponent />;
  }

  return {
    Component: RetryingComponent,
    retry: () => {
      LoadedComponent = lazy(load);
    }
  };
};
