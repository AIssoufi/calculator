import { act, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { prepareLazyChunk, renderWithStore } from '../../../app/testUtils';
import { prepareExplanationButton } from '../../explanation/testUtils';
import { selectShownToast } from '../../toast/toastSlice';
import { SessionRoute } from './SessionRoute';

prepareLazyChunk(() => import('../sessionCode'));
prepareExplanationButton();

/** Whether the chunk of the sessions fails to load, as offline or after a deploy. */
const chunk = vi.hoisted(() => ({ fails: false }));

vi.mock('../SessionPage', async importOriginal => {
  const original = await importOriginal<typeof import('../SessionPage')>();
  const { lazy } = await import('react');
  const failing = lazy(() =>
    Promise.reject(new Error('Failed to fetch dynamically imported module'))
  );

  return {
    ...original,
    get LazySessionPage() {
      return chunk.fails ? failing : original.LazySessionPage;
    }
  };
});

describe('SessionRoute', () => {
  afterEach(() => {
    chunk.fails = false;
    vi.restoreAllMocks();
  });

  it('loads the page of the session', async () => {
    // jsdom serves `/`, which holds no session identifier: the page says so without a connection.
    renderWithStore({ ui: <SessionRoute /> });
    await act(() => vi.dynamicImportSettled());

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Cette session n’existe plus' })
    ).toBeInTheDocument();
  });

  it('shows the calculator alone, and says « Session indisponible » with « Recharger », when the page fails to load', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    chunk.fails = true;
    const { store, container } = renderWithStore({ ui: <SessionRoute /> });

    await vi.waitFor(() => expect(container.querySelector('.app')).not.toBeNull());
    expect(selectShownToast(store.getState())).toMatchObject({
      message: 'Session indisponible',
      tone: 'error',
      action: { label: 'Recharger' }
    });
  });
});
