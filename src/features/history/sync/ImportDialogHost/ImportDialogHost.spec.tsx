import { act, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderWithStore } from '../../../../app/testUtils';
import { historyImportClosed, historyImportOpened } from '../../viewSlice';
import { ImportDialogHost } from './ImportDialogHost';

vi.mock('../ImportDialog', async () => {
  const { lazy } = await import('react');

  return {
    LazyImportDialog: lazy(() =>
      Promise.resolve({ default: () => <div role="dialog" aria-label="Importer l'historique" /> })
    )
  };
});

describe('ImportDialogHost', () => {
  it('renders nothing while the import is closed', () => {
    const { container } = renderWithStore({ ui: <ImportDialogHost /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('loads the dialog once the import opens, and removes it once it closes', async () => {
    const { store } = renderWithStore({ ui: <ImportDialogHost /> });

    act(() => {
      store.dispatch(historyImportOpened());
    });

    expect(
      await screen.findByRole('dialog', { name: "Importer l'historique" })
    ).toBeInTheDocument();

    act(() => {
      store.dispatch(historyImportClosed());
    });

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});
