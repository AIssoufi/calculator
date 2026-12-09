import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { renderWithStore } from '../../../../app/testUtils';
import { sessionChecked } from '../../../account/accountSlice';
import { TEST_USER } from '../../../account/testUtils';
import { createTestEntries } from '../../testUtils';
import { historyImportOpened } from '../../viewSlice';
import { IMPORT_OFFERED_STORAGE_KEY } from '../constants';
import type { ImportOffer, ImportResult } from '../start';
import { ImportDialog } from './ImportDialog';
import type { ImportApi } from './types';

/** The calculations of the device. */
const ENTRIES = createTestEntries(2);

/** Parameters of {@link createApi}. */
interface CreateApiParams {
  /** What the import offers. @default the two calculations, one with a note */
  offer?: ImportOffer;
  /** Gives what the import added, or a failure. @default the two calculations */
  runImport?: () => Promise<ImportResult>;
}

/** A sync whose import resolves as asked. */
const createApi = ({
  offer = { entries: ENTRIES, entryCount: 2, noteCount: 1 },
  runImport = () => Promise.resolve({ entryCount: 2, noteCount: 1, isPending: false })
}: CreateApiParams = {}) => ({
  readImportOffer: vi.fn<ImportApi['readImportOffer']>(() => offer),
  importDeviceHistory: vi.fn<ImportApi['importDeviceHistory']>(runImport),
  declineImport: vi.fn<ImportApi['declineImport']>()
});

/** Renders the import open for a signed-in user, with this sync, or one that fails to load. */
const renderOpen = (api: ImportApi | null = createApi()) => {
  const loadApi = () =>
    api ? Promise.resolve(api) : Promise.reject(new TypeError('Failed to fetch'));
  const rendered = renderWithStore({ ui: <ImportDialog loadApi={loadApi} /> });

  act(() => {
    rendered.store.dispatch(sessionChecked(TEST_USER));
    rendered.store.dispatch(historyImportOpened());
  });

  return rendered;
};

describe('ImportDialog', () => {
  it('opens as a modal dialog that welcomes the user and asks', async () => {
    renderOpen();

    const dialog = await screen.findByRole('dialog', { name: "Importer l'historique" });

    expect(dialog).toHaveAttribute('open');
    expect(dialog).toHaveAccessibleDescription('Bienvenue, Adam');
    expect(screen.getByText('adam@issoufi.fr')).toBeInTheDocument();
    expect(
      screen.getByText(
        '2 calculs et 1 note sont enregistrés sur cet appareil. Les ajouter à votre compte ?'
      )
    ).toBeInTheDocument();
  });

  it('imports, shows the import that runs, then what it added', async () => {
    let finish: (result: ImportResult) => void = () => undefined;
    const api = createApi({ runImport: () => new Promise(resolve => (finish = resolve)) });
    const { user, store } = renderOpen(api);

    await user.click(await screen.findByRole('button', { name: 'Ajouter à mon compte' }));

    expect(screen.getByLabelText('Import en cours')).toHaveTextContent('Import de 2 calculs…');
    expect(screen.getByRole('dialog')).toHaveFocus();

    await act(async () => {
      finish({ entryCount: 2, noteCount: 1, isPending: false });
    });

    expect(screen.getByRole('status')).toHaveTextContent(
      '2 calculs et 1 note importés. Ils sont maintenant sur tous vos appareils.'
    );

    await user.click(screen.getByRole('button', { name: 'Ouvrir la calculatrice' }));

    expect(store.getState().historyView.isImportOpen).toBe(false);
    expect(api.declineImport).not.toHaveBeenCalled();
  });

  it('says that the calculations reach the other devices later while they wait for the server', async () => {
    const { user } = renderOpen(
      createApi({
        runImport: () => Promise.resolve({ entryCount: 2, noteCount: 1, isPending: true })
      })
    );

    await user.click(await screen.findByRole('button', { name: 'Ajouter à mon compte' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      '2 calculs et 1 note ajoutés à votre compte. Ils rejoindront vos autres appareils dès que possible.'
    );
  });

  it('closes when the import fails before its end', async () => {
    const { user, store } = renderOpen(
      createApi({ runImport: () => Promise.reject(new Error('failed')) })
    );

    await user.click(await screen.findByRole('button', { name: 'Ajouter à mon compte' }));

    await waitFor(() => expect(store.getState().historyView.isImportOpen).toBe(false));
  });

  it('leaves the calculations on the device with « Ne pas importer »', async () => {
    const api = createApi();
    const { user, store } = renderOpen(api);

    await user.click(await screen.findByRole('button', { name: 'Ne pas importer' }));

    expect(api.declineImport).toHaveBeenCalledTimes(1);
    expect(store.getState().historyView.isImportOpen).toBe(false);
  });

  it('closes with Escape without deciding', async () => {
    const api = createApi();
    const { store } = renderOpen(api);

    fireEvent(await screen.findByRole('dialog'), new Event('cancel', { cancelable: true }));

    expect(store.getState().historyView.isImportOpen).toBe(false);
    expect(api.declineImport).not.toHaveBeenCalled();
    expect(api.importDeviceHistory).not.toHaveBeenCalled();
  });

  it('closes while it asks when another tab answered the import, and not after', async () => {
    const answerElsewhere = (newValue: string | null) => {
      act(() => {
        window.dispatchEvent(
          new StorageEvent('storage', { key: IMPORT_OFFERED_STORAGE_KEY, newValue })
        );
      });
    };
    const asking = renderOpen();

    await screen.findByRole('button', { name: 'Ajouter à mon compte' });
    answerElsewhere(null);
    expect(asking.store.getState().historyView.isImportOpen).toBe(true);
    answerElsewhere('1');
    expect(asking.store.getState().historyView.isImportOpen).toBe(false);
    asking.unmount();

    const done = renderOpen();

    await done.user.click(await screen.findByRole('button', { name: 'Ajouter à mon compte' }));
    await screen.findByRole('button', { name: 'Ouvrir la calculatrice' });
    answerElsewhere('1');
    expect(done.store.getState().historyView.isImportOpen).toBe(true);
  });

  it('closes at once when the device holds nothing to import', async () => {
    const { store } = renderOpen(
      createApi({ offer: { entries: [], entryCount: 0, noteCount: 0 } })
    );

    await waitFor(() => expect(store.getState().historyView.isImportOpen).toBe(false));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes when the sync does not load', async () => {
    const { store } = renderOpen(null);

    await waitFor(() => expect(store.getState().historyView.isImportOpen).toBe(false));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('renders nothing for a visitor', () => {
    const { container } = renderWithStore({ ui: <ImportDialog loadApi={vi.fn()} /> });

    expect(container).toBeEmptyDOMElement();
  });
});
