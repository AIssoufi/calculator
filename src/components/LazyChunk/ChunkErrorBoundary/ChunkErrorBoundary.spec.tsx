import { render, screen } from '@testing-library/react';

import { ChunkErrorBoundary } from './ChunkErrorBoundary';

function Failing(): never {
  throw new Error('The chunk failed to load.');
}

describe('ChunkErrorBoundary', () => {
  beforeEach(() => {
    // React reports each error it catches on the console.
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('renders its content', () => {
    render(
      <ChunkErrorBoundary>
        <p>Historique</p>
      </ChunkErrorBoundary>
    );

    expect(screen.getByText('Historique')).toBeInTheDocument();
  });

  it('renders nothing once its content throws, and says so once', () => {
    const onError = vi.fn();

    const { container } = render(
      <ChunkErrorBoundary onError={onError}>
        <Failing />
      </ChunkErrorBoundary>
    );

    expect(container).toBeEmptyDOMElement();
    expect(onError).toHaveBeenCalledOnce();
  });

  it('leaves the rest of the page as it is, without onError', () => {
    render(
      <>
        <p>Calculatrice</p>
        <ChunkErrorBoundary>
          <Failing />
        </ChunkErrorBoundary>
      </>
    );

    expect(screen.getByText('Calculatrice')).toBeInTheDocument();
  });

  it('renders nothing without content', () => {
    const { container } = render(<ChunkErrorBoundary />);

    expect(container).toBeEmptyDOMElement();
  });
});
