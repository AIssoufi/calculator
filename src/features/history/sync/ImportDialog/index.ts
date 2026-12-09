import { lazy } from 'react';

/**
 * The import of the history of the device, loaded on demand the first time it opens, with the code
 * of the sync it shares a chunk with.
 */
export const LazyImportDialog = lazy(() =>
  import('./ImportDialog').then(module => ({ default: module.ImportDialog }))
);
