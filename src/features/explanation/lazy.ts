import { lazy } from 'react';

/** Loads the button and the explanation it opens, which share one chunk. */
const loadChunk = () => import('./chunk');

/**
 * The button of the screen that opens the explanation of the order of the operations, loaded on
 * demand, so that the main script of the page stays light (journal J80).
 */
export const LazyExplanationButton = lazy(() =>
  loadChunk().then(module => ({ default: module.ExplanationButton }))
);

/** The explanation itself, in the chunk of its button: it opens without the network. */
export const LazyExplanation = lazy(() =>
  loadChunk().then(module => ({ default: module.Explanation }))
);
