import { render, screen, waitFor } from '@testing-library/react';

import { LazyChunk } from './LazyChunk';
import { createRetryingLazy } from './utils';

function Loaded() {
  return <p>Historique</p>;
}

const OFFLINE = new Error('Failed to fetch dynamically imported module');

describe('LazyChunk', () => {
  beforeEach(() => {
    // React reports each error it catches on the console.
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('renders nothing while the chunk loads, then the component', async () => {
    const chunk = createRetryingLazy(() => Promise.resolve({ default: Loaded }));

    render(<LazyChunk chunk={chunk} />);

    expect(screen.queryByText('Historique')).toBeNull();
    expect(await screen.findByText('Historique')).toBeInTheDocument();
  });

  it('renders nothing for a chunk that fails, leaving the page as it is, and says so', async () => {
    const onError = vi.fn();
    const chunk = createRetryingLazy(() => Promise.reject(OFFLINE));

    render(
      <>
        <p>Calculatrice</p>
        <LazyChunk chunk={chunk} onError={onError} />
      </>
    );

    await waitFor(() => expect(onError).toHaveBeenCalledOnce());
    expect(screen.getByText('Calculatrice')).toBeInTheDocument();
  });

  it('loads a failed chunk again the next time it renders', async () => {
    const load = vi
      .fn<() => Promise<{ default: typeof Loaded }>>()
      .mockRejectedValueOnce(OFFLINE)
      .mockResolvedValue({ default: Loaded });
    const chunk = createRetryingLazy(load);
    const onError = vi.fn();

    const { unmount } = render(<LazyChunk chunk={chunk} onError={onError} />);
    await waitFor(() => expect(onError).toHaveBeenCalledOnce());
    unmount();
    render(<LazyChunk chunk={chunk} />);

    expect(await screen.findByText('Historique')).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('renders nothing without a chunk', () => {
    const { container } = render(<LazyChunk />);

    expect(container).toBeEmptyDOMElement();
  });
});
