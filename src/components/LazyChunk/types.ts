import type { ComponentType } from 'react';

/** Loads the chunk of a component on demand: a dynamic `import()` that gives it as `default`. */
export type ChunkLoader = () => Promise<{ default: ComponentType }>;

/** A component loaded on demand, whose failed load can be tried again. */
export interface RetryingLazy {
  /** Component to render inside `<Suspense>`: the loaded one, once its chunk arrives. */
  Component: ComponentType;
  /** Forgets a failed load, so that the next render of the component loads it again. */
  retry: () => void;
}
