import { act, screen } from '@testing-library/react';

import { prepareLazyChunk, renderWithStore } from '../../../app/testUtils';
import { SharedLink } from './SharedLink';

prepareLazyChunk(() => import('../shareCode'));

/** Whether the chunk of the card fails to load, as offline or after a deploy. */
const chunk = vi.hoisted(() => ({ fails: false }));

vi.mock('../SharedCard', async importOriginal => {
  const original = await importOriginal<typeof import('../SharedCard')>();
  const { lazy } = await import('react');
  const failing = lazy(() =>
    Promise.reject(new Error('Failed to fetch dynamically imported module'))
  );

  return {
    ...original,
    get LazySharedCard() {
      return chunk.fails ? failing : original.LazySharedCard;
    }
  };
});

describe('SharedLink', () => {
  afterEach(() => {
    chunk.fails = false;
    window.history.replaceState(null, '', '/');
    vi.restoreAllMocks();
  });

  it('renders nothing when the address carries no calculation', () => {
    window.history.replaceState(null, '', '/?n=TVA');
    const { container } = renderWithStore({ ui: <SharedLink /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('loads the card of the calculation the address carries', async () => {
    window.history.replaceState(null, '', '/?c=1250x12%25');
    renderWithStore({ ui: <SharedLink /> });
    // The card loads its code on demand, which can take over a second on a loaded machine: wait for
    // that load, after which act lets React render the card.
    await act(() => vi.dynamicImportSettled());

    expect(screen.getByRole('region', { name: 'Calcul partagé' })).toHaveTextContent('150');
  });

  it('renders nothing when the card fails to load, and leaves the link for a reload', async () => {
    chunk.fails = true;
    vi.spyOn(console, 'error').mockImplementation(() => {});
    window.history.replaceState(null, '', '/?c=1250x12%25');
    const { container } = renderWithStore({ ui: <SharedLink /> });

    await vi.waitFor(() => expect(console.error).toHaveBeenCalled());

    expect(container).toBeEmptyDOMElement();
    expect(window.location.search).toBe('?c=1250x12%25');
  });
});
