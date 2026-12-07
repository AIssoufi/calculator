import { Component, type ReactNode } from 'react';

/** Props of {@link ChunkErrorBoundary}. */
interface ChunkErrorBoundaryProps {
  /** Content, which renders nothing once it throws. */
  children?: ReactNode;
  /** Called once the content throws, such as a chunk that failed to load. */
  onError?: () => void;
}

/** State of {@link ChunkErrorBoundary}. */
interface ChunkErrorBoundaryState {
  /** Whether the content threw. */
  hasFailed: boolean;
}

/**
 * Renders its content, or nothing once the content throws, so that a chunk that fails to load,
 * offline or after a deploy, never takes the rest of the page down. React offers error boundaries
 * as classes only. A new mount renders the content again.
 */
export class ChunkErrorBoundary extends Component<
  ChunkErrorBoundaryProps,
  ChunkErrorBoundaryState
> {
  state: ChunkErrorBoundaryState = { hasFailed: false };

  static getDerivedStateFromError(): ChunkErrorBoundaryState {
    return { hasFailed: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    return this.state.hasFailed ? null : (this.props.children ?? null);
  }
}
