import { Suspense, type ComponentType } from 'react';

import { ChunkErrorBoundary } from './ChunkErrorBoundary';

/** Props of {@link LazyChunk}. */
interface LazyChunkProps {
  /** Component loaded on demand, made by `lazy` of React; without one, nothing renders. */
  chunk?: ComponentType;
  /** Called once the chunk fails to load. */
  onError?: () => void;
}

/**
 * Renders a component loaded on demand: nothing while its chunk loads, then the component. A chunk
 * that fails to load renders nothing either, leaving the rest of the page as it is, until the page
 * reloads: the browser keeps the failure of a module, and loads it again only then (journal J83).
 */
export function LazyChunk({ chunk: ChunkComponent, onError }: LazyChunkProps) {
  if (!ChunkComponent) {
    return null;
  }

  return (
    <ChunkErrorBoundary onError={onError}>
      <Suspense fallback={null}>
        <ChunkComponent />
      </Suspense>
    </ChunkErrorBoundary>
  );
}
