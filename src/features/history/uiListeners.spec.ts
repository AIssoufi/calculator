import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';

import calculatorReducer, {
  pressDigit,
  pressOperator,
  selectDisplayValue,
  selectExpression
} from '../calculator/calculatorSlice';
import { EMPTY_EXPRESSION } from '../calculator/constants';
import toastReducer from '../toast/toastSlice';
import {
  copyHistoryResult,
  reloadPage,
  reportHistoryUnavailable,
  reuseHistoryEntry
} from './actions';
import { HISTORY_PANEL_STORAGE_KEY, REUSE_FOCUS_DELAY_MS } from './constants';
import historyReducer, {
  addHistoryEntry,
  clearHistory,
  createHistoryState,
  deleteHistoryEntry,
  saveHistoryNote,
  undoHistoryRemoval
} from './historySlice';
import { createMemoryStorage, createTestEntries } from './testUtils';
import type { HistoryStorage } from './types';
import {
  addHistoryUiListeners,
  type HistoryClipboard,
  type HistoryUiListenerState
} from './uiListeners';
import historyViewReducer, {
  addLastEntryNote,
  closeHistorySheet,
  openHistorySheet,
  toggleHistoryPanel
} from './viewSlice';

/** Parameters of {@link setup}. */
interface SetupParams {
  /** Storage that keeps the state of the panel. */
  storage?: HistoryStorage | null;
  /** Clipboard the results are copied to. */
  clipboard?: HistoryClipboard | null;
  /** Reloads the page. */
  reload?: () => void;
}

/** Creates a store with two entries, whose listeners show the toasts and copy the results. */
const setup = ({
  storage = createMemoryStorage(),
  clipboard = null,
  reload = vi.fn()
}: SetupParams = {}) => {
  const listenerMiddleware = createListenerMiddleware<HistoryUiListenerState>();
  const removeListeners = addHistoryUiListeners({
    startListening: listenerMiddleware.startListening,
    storage,
    clipboard,
    reload
  });
  const entries = createTestEntries(2);
  const store = configureStore({
    reducer: {
      calculator: calculatorReducer,
      history: historyReducer,
      historyView: historyViewReducer,
      toast: toastReducer
    },
    preloadedState: { history: createHistoryState(entries) },
    middleware: getDefault => getDefault().prepend(listenerMiddleware.middleware)
  });

  return { store, entries, removeListeners, reload };
};

describe('addHistoryUiListeners', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.useRealTimers();
  });

  it('shows « Calcul supprimé » with « Annuler » once a row is deleted (J8)', () => {
    const { store, entries } = setup();

    store.dispatch(deleteHistoryEntry(entries[0].id));

    expect(store.getState().toast.shown).toMatchObject({
      message: 'Calcul supprimé',
      action: { label: 'Annuler', dispatched: { type: undoHistoryRemoval.type } }
    });
  });

  it('shows « Historique effacé » with « Annuler » once the whole history is deleted', () => {
    const { store } = setup();

    store.dispatch(clearHistory());

    expect(store.getState().toast.shown).toMatchObject({
      message: 'Historique effacé',
      action: { label: 'Annuler', dispatched: { type: undoHistoryRemoval.type } }
    });
  });

  it('shows no toast for a deletion that removes nothing', () => {
    const { store } = setup();

    store.dispatch(deleteHistoryEntry('missing'));

    expect(store.getState().toast.shown).toBeNull();
  });

  it('copies the result given, then shows « Copié »', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    const { store } = setup({ clipboard: { writeText } });

    store.dispatch(copyHistoryResult('58,65'));

    expect(writeText).toHaveBeenCalledWith('58,65');
    await vi.waitFor(() => expect(store.getState().toast.shown?.message).toBe('Copié'));
  });

  it('shows « Copie impossible » when the browser refuses the copy', async () => {
    const writeText = vi.fn(() => Promise.reject(new DOMException('Denied', 'NotAllowedError')));
    const { store } = setup({ clipboard: { writeText } });

    store.dispatch(copyHistoryResult('150'));

    await vi.waitFor(() =>
      expect(store.getState().toast.shown).toMatchObject({
        message: 'Copie impossible',
        tone: 'error'
      })
    );
  });

  it('shows « Copie impossible » without clipboard', async () => {
    const { store } = setup({ clipboard: null });

    store.dispatch(copyHistoryResult('150'));

    await vi.waitFor(() => expect(store.getState().toast.shown?.message).toBe('Copie impossible'));
  });

  it('keeps the state of the panel in the storage once the user closes or opens it (J14)', () => {
    const storage = createMemoryStorage();
    const { store } = setup({ storage });

    store.dispatch(toggleHistoryPanel());

    expect(storage.items.get(HISTORY_PANEL_STORAGE_KEY)).toBe('closed');

    store.dispatch(toggleHistoryPanel());

    expect(storage.items.get(HISTORY_PANEL_STORAGE_KEY)).toBe('open');
  });

  it('keeps the panel for the visit only without storage', () => {
    const { store } = setup({ storage: null });

    store.dispatch(toggleHistoryPanel());

    expect(store.getState().historyView.isPanelOpen).toBe(false);
  });

  it('hides the toast of the sheet once the sheet closes (J87)', () => {
    const { store, entries } = setup();

    store.dispatch(openHistorySheet());
    store.dispatch(deleteHistoryEntry(entries[0].id));
    store.dispatch(closeHistorySheet());

    expect(store.getState().toast.shown).toBeNull();
    expect(store.getState().history.entries.filter(entry => entry.deletedAt === null)).toHaveLength(
      1
    );
  });

  it('closes the sheet as usual without a toast', () => {
    const { store } = setup();

    store.dispatch(openHistorySheet());
    store.dispatch(closeHistorySheet());

    expect(store.getState().historyView.isSheetOpen).toBe(false);
    expect(store.getState().toast.shown).toBeNull();
  });

  it('puts a reused result back on the screen, with an empty expression (M4)', () => {
    const { store, entries } = setup();

    store.dispatch(pressDigit('5'));
    store.dispatch(pressOperator('+'));
    store.dispatch(reuseHistoryEntry({ id: entries[0].id, result: '-7.25' }));

    expect(selectDisplayValue(store.getState())).toBe('-7.25');
    expect(selectExpression(store.getState())).toEqual(EMPTY_EXPRESSION);
  });

  it('closes the sheet once a result is reused, so that the screen shows', () => {
    const { store, entries } = setup();

    store.dispatch(openHistorySheet());
    store.dispatch(reuseHistoryEntry({ id: entries[0].id, result: '150' }));

    expect(store.getState().historyView.isSheetOpen).toBe(false);
    expect(store.getState().historyView.isPanelOpen).toBe(true);
  });

  it('gives the focus to = once the reused number shows, for Enter (J94)', async () => {
    vi.useFakeTimers();
    const { store, entries } = setup();
    document.body.innerHTML = `
      <button type="button" data-key-id="equals">=</button>
      <button type="button" class="reuse">Réutiliser</button>
    `;
    const reuse = document.querySelector<HTMLElement>('.reuse');
    reuse?.focus();

    store.dispatch(reuseHistoryEntry({ id: entries[0].id, result: '150' }));
    // The sheet that closes gives its focus back meanwhile.
    reuse?.focus();

    expect(reuse).toHaveFocus();

    await vi.advanceTimersByTimeAsync(REUSE_FOCUS_DELAY_MS);

    expect(document.querySelector('[data-key-id="equals"]')).toHaveFocus();
  });

  it('gives the focus to nothing when the page has no keys', async () => {
    vi.useFakeTimers();
    const { store, entries } = setup();
    document.body.innerHTML = '<button type="button" class="reuse">Réutiliser</button>';
    const reuse = document.querySelector<HTMLElement>('.reuse');
    reuse?.focus();

    store.dispatch(reuseHistoryEntry({ id: entries[0].id, result: '150' }));
    await vi.advanceTimersByTimeAsync(REUSE_FOCUS_DELAY_MS);

    expect(reuse).toHaveFocus();
  });

  it('leaves the screen as it is for a result that is not a number', () => {
    const { store, entries } = setup();

    store.dispatch(pressDigit('7'));
    store.dispatch(reuseHistoryEntry({ id: entries[0].id, result: '' }));

    expect(selectDisplayValue(store.getState())).toBe('7');
  });

  it('shows « Note enregistrée » once a note is saved, but not once it is emptied', () => {
    const { store, entries } = setup();

    store.dispatch(saveHistoryNote({ id: entries[0].id, note: '  ' }));

    expect(store.getState().toast.shown).toBeNull();

    store.dispatch(saveHistoryNote({ id: entries[0].id, note: ' TVA facture ' }));

    expect(store.getState().toast.shown).toMatchObject({
      message: 'Note enregistrée',
      action: null
    });
  });

  it('keeps the panel open once the chip « Ajouter une note » opens it (J14)', () => {
    const storage = createMemoryStorage();
    const { store } = setup({ storage });

    store.dispatch(toggleHistoryPanel());
    store.dispatch(addHistoryEntry({ expression: [], result: '12' }));
    store.dispatch(addLastEntryNote({ inPanel: true }));

    expect(store.getState().historyView.isPanelOpen).toBe(true);
    expect(storage.items.get(HISTORY_PANEL_STORAGE_KEY)).toBe('open');
  });

  it('shows « Historique indisponible » with « Recharger » when the history fails to load (Q48)', () => {
    const { store, reload } = setup();

    store.dispatch(reportHistoryUnavailable());

    expect(store.getState().toast.shown).toMatchObject({
      message: 'Historique indisponible',
      tone: 'error',
      action: { label: 'Recharger', dispatched: { type: reloadPage.type } }
    });
    expect(reload).not.toHaveBeenCalled();
  });

  it('shows the toast again at each failure, the browser keeping the failure of a module (J83)', () => {
    const { store } = setup();

    store.dispatch(reportHistoryUnavailable());
    const first = store.getState().toast.shown;
    store.dispatch(reportHistoryUnavailable());

    expect(store.getState().toast.shown?.message).toBe('Historique indisponible');
    expect(store.getState().toast.shown?.id).not.toBe(first?.id);
  });

  it('reloads the page from « Recharger », once a press', () => {
    const { store, reload } = setup();

    store.dispatch(reloadPage());

    expect(reload).toHaveBeenCalledOnce();
  });

  it('shows no toast and reloads nothing once the listeners are removed', () => {
    const { store, entries, removeListeners, reload } = setup();

    removeListeners();
    store.dispatch(deleteHistoryEntry(entries[0].id));
    store.dispatch(reportHistoryUnavailable());
    store.dispatch(reloadPage());

    expect(store.getState().toast.shown).toBeNull();
    expect(reload).not.toHaveBeenCalled();
  });
});
