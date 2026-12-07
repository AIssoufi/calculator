import { render, screen, waitFor } from '@testing-library/react';
import { lazy } from 'react';

import { LazyChunk } from './LazyChunk';

/** The component of a chunk that loads. */
function Loaded() {
  return <p>Historique</p>;
}

/** The error of a chunk that fails to load, offline or after a deploy. */
const OFFLINE = new Error('Failed to fetch dynamically imported module');

describe('LazyChunk', () => {
  beforeEach(() => {
    // React reports each error it catches on the console.
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('renders nothing while the chunk loads, then the component', async () => {
    const chunk = lazy(() => Promise.resolve({ default: Loaded }));

    render(<LazyChunk chunk={chunk} />);

    expect(screen.queryByText('Historique')).toBeNull();
    expect(await screen.findByText('Historique')).toBeInTheDocument();
  });

  it('renders nothing for a chunk that fails, leaving the page as it is, and says so', async () => {
    const onError = vi.fn();
    const chunk = lazy(() => Promise.reject(OFFLINE));

    render(
      <>
        <p>Calculatrice</p>
        <LazyChunk chunk={chunk} onError={onError} />
      </>
    );

    await waitFor(() => expect(onError).toHaveBeenCalledOnce());
    expect(screen.getByText('Calculatrice')).toBeInTheDocument();
  });

  it('renders nothing without a chunk', () => {
    const { container } = render(<LazyChunk />);

    expect(container).toBeEmptyDOMElement();
  });
});
