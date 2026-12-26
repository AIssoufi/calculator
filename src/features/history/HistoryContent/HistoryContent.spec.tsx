import { act, screen, within } from '@testing-library/react';

import { ENGLISH_TRANSLATIONS } from '../../../app/english';
import { renderWithStore } from '../../../app/testUtils';
import { sessionChecked } from '../../account/accountSlice';
import { setLanguage } from '../../language/language';
import { undoHistoryRemoval } from '../historySlice';
import { setSyncRetry, setSyncView, type SyncView } from '../sync/view';
import { createTestEntries, createTestEntry, TEST_NOW } from '../testUtils';
import { editHistoryNote } from '../viewSlice';
import HistoryContent from './HistoryContent';

describe('HistoryContent', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(TEST_NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('heads the history with the count of its calculations', () => {
    renderWithStore({ ui: <HistoryContent />, entries: createTestEntries(3) });

    expect(screen.getByRole('heading', { level: 2, name: 'Historique 3' })).toBeInTheDocument();
  });

  it('shows the text of an empty history, without « Tout effacer »', () => {
    renderWithStore({ ui: <HistoryContent /> });

    expect(screen.getByRole('heading', { level: 2, name: 'Historique 0' })).toBeInTheDocument();
    expect(screen.getByText("Aucun calcul pour l'instant")).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Tout effacer' })).toBeNull();
  });

  it('reminds that the calculations stay on the device, and offers to sign in', async () => {
    const { store, user } = renderWithStore({ ui: <HistoryContent /> });
    const signIn = screen.getByRole('button', { name: 'Se connecter' });

    expect(signIn.closest('p')).toHaveTextContent(
      'Les calculs restent sur cet appareil. Se connecter pour les retrouver partout.'
    );
    expect(signIn.closest('p')).toHaveClass('history__footer');

    await user.click(signIn);

    expect(store.getState().account.signIn.isOpen).toBe(true);
  });

  it('reminds that the calculations stay on the device once signed in, while no sync runs', () => {
    const { store } = renderWithStore({ ui: <HistoryContent /> });

    act(() => {
      store.dispatch(
        sessionChecked({
          name: 'Ada',
          email: 'ada@example.org',
          displayName: 'Ada',
          provider: null
        })
      );
    });

    expect(screen.getByText('Les calculs restent sur cet appareil.')).toHaveClass(
      'history__footer'
    );
    expect(screen.queryByRole('button', { name: 'Se connecter' })).toBeNull();
  });

  it('deletes every calculation with « Tout effacer », which « Annuler » puts back', async () => {
    vi.useRealTimers();
    const entries = createTestEntries(2);
    const { store, user } = renderWithStore({ ui: <HistoryContent />, entries });

    await user.click(screen.getByRole('button', { name: 'Tout effacer' }));

    expect(screen.getByText("Aucun calcul pour l'instant")).toBeInTheDocument();
    expect(store.getState().toast.shown?.message).toBe('Historique effacé');
    expect(screen.getByRole('searchbox', { name: "Rechercher dans l'historique" })).toHaveFocus();

    act(() => {
      store.dispatch(undoHistoryRemoval());
    });

    expect(await screen.findByRole('heading', { name: 'Historique 2' })).toBeInTheDocument();
  });

  it('lists only the calculations the search finds, by number or by note', async () => {
    vi.useRealTimers();
    const { user } = renderWithStore({
      ui: <HistoryContent />,
      entries: [
        createTestEntry({ note: 'TVA facture Dupont' }),
        createTestEntry({ result: '58.65', note: 'Courses' })
      ]
    });
    const search = screen.getByRole('searchbox', { name: "Rechercher dans l'historique" });

    expect(search).toHaveAttribute('placeholder', 'Rechercher un nombre ou une note');

    await user.type(search, 'tva');

    const list = screen.getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
    expect(within(list).getByText('TVA facture Dupont')).toBeInTheDocument();
  });

  it('quotes the text of a search that finds nothing', async () => {
    vi.useRealTimers();
    const { user } = renderWithStore({ ui: <HistoryContent />, entries: [createTestEntry()] });

    await user.type(screen.getByRole('searchbox'), ' loyer ');

    expect(screen.getByText('Aucun calcul ne correspond à « loyer »')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tout effacer' })).toBeInTheDocument();
  });

  it('clears a search that hides the row whose note opens, and only then', async () => {
    vi.useRealTimers();
    const tva = createTestEntry({ note: 'TVA facture Dupont' });
    const courses = createTestEntry({ result: '58.65', note: 'Courses' });
    const { store, user } = renderWithStore({ ui: <HistoryContent />, entries: [tva, courses] });
    const search = screen.getByRole('searchbox', { name: "Rechercher dans l'historique" });

    await user.type(search, 'tva');
    act(() => {
      store.dispatch(editHistoryNote(courses.id));
    });

    expect(search).toHaveValue('');
    expect(screen.getByRole('textbox', { name: 'Note du calcul' })).toBeInTheDocument();

    await user.type(search, 'tva');

    expect(search).toHaveValue('tva');
    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(1);
  });

  it('keeps a search that shows the row whose note opens', async () => {
    vi.useRealTimers();
    const tva = createTestEntry({ note: 'TVA facture Dupont' });
    const { store, user } = renderWithStore({
      ui: <HistoryContent />,
      entries: [tva, createTestEntry({ note: 'Courses' })]
    });
    const search = screen.getByRole('searchbox', { name: "Rechercher dans l'historique" });

    await user.type(search, 'tva');
    await act(async () => {
      store.dispatch(editHistoryNote(tva.id));
    });

    expect(search).toHaveValue('tva');
  });

  it('closes a note field that a later search hides, so it never takes the focus', async () => {
    vi.useRealTimers();
    const tva = createTestEntry({ note: 'TVA facture Dupont' });
    const { store, user } = renderWithStore({
      ui: <HistoryContent />,
      entries: [tva, createTestEntry({ note: 'Courses' })]
    });
    const search = screen.getByRole('searchbox', { name: "Rechercher dans l'historique" });

    act(() => {
      store.dispatch(editHistoryNote(tva.id));
    });
    await user.click(search);
    await user.type(search, 'tvb');

    expect(store.getState().historyView.editingNoteId).toBeNull();

    await user.type(search, '{Backspace}');

    expect(screen.getByText('TVA facture Dupont')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Note du calcul' })).toBeNull();
    expect(search).toHaveFocus();
    expect(search).toHaveValue('tv');
  });

  it('keeps the field of a note open while the search still shows its row', async () => {
    vi.useRealTimers();
    const tva = createTestEntry({ note: 'TVA facture Dupont' });
    const { store, user } = renderWithStore({
      ui: <HistoryContent />,
      entries: [tva, createTestEntry({ note: 'Courses' })]
    });
    const search = screen.getByRole('searchbox', { name: "Rechercher dans l'historique" });

    act(() => {
      store.dispatch(editHistoryNote(tva.id));
    });
    await user.click(search);
    await user.type(search, 'tva');

    expect(store.getState().historyView.editingNoteId).toBe(tva.id);
    expect(search).toHaveFocus();
  });

  it('shows « Fermer » only in the sheet, which it closes', async () => {
    vi.useRealTimers();
    const onClose = vi.fn();
    const { user, unmount } = renderWithStore({ ui: <HistoryContent onClose={onClose} /> });

    await user.click(screen.getByRole('button', { name: 'Fermer' }));

    expect(onClose).toHaveBeenCalledTimes(1);

    unmount();
    renderWithStore({ ui: <HistoryContent /> });

    expect(screen.queryByRole('button', { name: 'Fermer' })).toBeNull();
  });
});

describe('HistoryContent while the account history syncs', () => {
  /** Shows this view of the sync. */
  const showSync = (view: SyncView) => {
    act(() => {
      setSyncView(view);
    });
  };

  // The history is still mounted here: the view it follows changes inside act.
  afterEach(() => {
    act(() => {
      setSyncView(null);
    });
    setSyncRetry(null);
  });

  it('shows the pill under the title, dims the rows that wait, and drops the reminder', () => {
    const [waiting, synced] = createTestEntries(2);

    renderWithStore({ ui: <HistoryContent />, entries: [waiting, synced] });
    showSync({ status: 'synced', pendingIds: [waiting.id], hasLoaded: true });

    const rows = screen.getAllByRole('listitem');

    expect(screen.getByText('Synchronisé')).toHaveClass('e-pill--live');
    expect(screen.getByText('Synchronisé').parentElement).toHaveClass('history__sync');
    expect(rows[0]).toHaveClass('is-pending');
    expect(rows[1]).not.toHaveClass('is-pending');
    expect(screen.queryByText('Les calculs restent sur cet appareil.')).toBeNull();
  });

  it('counts what waits while offline', () => {
    const [entry] = createTestEntries(1);

    renderWithStore({ ui: <HistoryContent />, entries: [entry] });
    showSync({ status: 'offline', pendingIds: [entry.id, 'deleted'], hasLoaded: true });

    expect(screen.getByText('Hors ligne · 2 en attente')).toHaveClass('e-pill--offline');
  });

  it('shows skeletons while the history of the account loads for the first time', () => {
    const { container } = renderWithStore({ ui: <HistoryContent /> });

    showSync({ status: 'syncing', pendingIds: [], hasLoaded: false });

    expect(container.firstElementChild).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('heading', { level: 2, name: 'Historique' })).toBeInTheDocument();
    expect(screen.getByText('Synchronisation…').parentElement).toHaveClass('history__tools');
    expect(container.querySelector('.history-skeleton')).not.toBeNull();
    expect(screen.queryByRole('searchbox')).toBeNull();
  });

  it('shows the calculations of the device rather than skeletons', () => {
    const { container } = renderWithStore({
      ui: <HistoryContent />,
      entries: createTestEntries(1)
    });

    showSync({ status: 'syncing', pendingIds: [], hasLoaded: false });

    expect(container.querySelector('.history-skeleton')).toBeNull();
    expect(screen.getByRole('searchbox')).toBeInTheDocument();
    expect(screen.getByText('Synchronisation…').parentElement).toHaveClass('history__sync');
  });

  it('says a sync that failed, and syncs again from « Réessayer »', async () => {
    const retry = vi.fn();
    const { user } = renderWithStore({ ui: <HistoryContent /> });

    setSyncRetry(retry);
    showSync({ status: 'failed', pendingIds: [], hasLoaded: false });

    const banner = screen.getByRole('alert');

    expect(banner).toHaveTextContent("Impossible de charger l'historique.");
    expect(banner).toHaveClass('e-banner--lost');
    expect(screen.queryByText('Synchronisé')).toBeNull();

    await user.click(within(banner).getByRole('button', { name: 'Réessayer' }));

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('says « Synchronisation impossible. » over the calculations it shows', () => {
    renderWithStore({ ui: <HistoryContent />, entries: createTestEntries(2) });

    showSync({ status: 'failed', pendingIds: [], hasLoaded: true });

    expect(screen.getByRole('alert')).toHaveTextContent('Synchronisation impossible.Réessayer');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('searchbox')).toBeInTheDocument();
  });
});

describe('HistoryContent in English', () => {
  /** Shows this view of the sync. */
  const showSync = (view: SyncView) => {
    act(() => {
      setSyncView(view);
    });
  };

  beforeEach(() => {
    setLanguage({ language: 'en', translations: ENGLISH_TRANSLATIONS });
  });

  // The history is still mounted here: the view it follows changes inside act.
  afterEach(() => {
    act(() => {
      setSyncView(null);
    });
    setSyncRetry(null);
  });

  it('shows the texts around the list in English', () => {
    renderWithStore({ ui: <HistoryContent onClose={vi.fn()} />, entries: createTestEntries(1) });

    expect(screen.getByRole('heading', { level: 2, name: 'History 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear all' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
    const search = screen.getByRole('searchbox', { name: 'Search the history' });
    expect(search).toHaveAttribute('placeholder', 'Search for a number or a note');
    const footer = screen.getByText(/^Calculations stay on this device\./);
    expect(footer).toHaveClass('history__footer');
  });

  it('says a sync that failed, and syncs again from "Retry"', async () => {
    const retry = vi.fn();
    const { user } = renderWithStore({ ui: <HistoryContent /> });

    setSyncRetry(retry);
    showSync({ status: 'failed', pendingIds: [], hasLoaded: false });

    const banner = screen.getByRole('alert');

    expect(banner).toHaveTextContent('Could not load the history.');
    expect(banner).toHaveClass('e-banner--lost');
    expect(screen.queryByText('Synced')).toBeNull();

    await user.click(within(banner).getByRole('button', { name: 'Retry' }));

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('says "Could not sync." over the calculations it shows', () => {
    renderWithStore({ ui: <HistoryContent />, entries: createTestEntries(2) });

    showSync({ status: 'failed', pendingIds: [], hasLoaded: true });

    expect(screen.getByRole('alert')).toHaveTextContent('Could not sync.Retry');
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('searchbox')).toBeInTheDocument();
  });
});
