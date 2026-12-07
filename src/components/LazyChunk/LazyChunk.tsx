import { Suspense } from 'react';

import { ChunkErrorBoundary } from './ChunkErrorBoundary';
import type { RetryingLazy } from './types';

/** Props of {@link LazyChunk}. */
interface LazyChunkProps {
  /** Component loaded on demand, made by `createRetryingLazy`; without one, nothing renders. */
  chunk?: RetryingLazy;
  /** Called once the chunk fails to load, after its load is forgotten. */
  onError?: () => void;
}

/**
 * Renders a component loaded on demand: nothing while its chunk loads, then the component. A chunk
 * that fails to load renders nothing either, leaving the rest of the page as it is, and loads again
 * the next time it renders.
 */
export function LazyChunk({ chunk, onError }: LazyChunkProps) {
  if (!chunk) {
    return null;
  }

  const { Component: ChunkComponent, retry } = chunk;

  const fail = () => {
    retry();
    onError?.();
  };

  return (
    <ChunkErrorBoundary onError={fail}>
      <Suspense fallback={null}>
        <ChunkComponent />
      </Suspense>
    </ChunkErrorBoundary>
  );
}
