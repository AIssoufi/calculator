import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';

import toastReducer from '../toast/toastSlice';
import { copyHistoryResult } from './actions';
import { HISTORY_PANEL_STORAGE_KEY } from './constants';
import historyReducer, {
  clearHistory,
  createHistoryState,
  deleteHistoryEntry,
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
}

/** Creates a store with two entries, whose listeners show the toasts and copy the results. */
const setup = ({ storage = createMemoryStorage(), clipboard = null }: SetupParams = {}) => {
  const listenerMiddleware = createListenerMiddleware<HistoryUiListenerState>();
  const removeListeners = addHistoryUiListeners({
    startListening: listenerMiddleware.startListening,
    storage,
    clipboard
  });
  const entries = createTestEntries(2);
  const store = configureStore({
    reducer: { history: historyReducer, historyView: historyViewReducer, toast: toastReducer },
    preloadedState: { history: createHistoryState(entries) },
    middleware: getDefault => getDefault().prepend(listenerMiddleware.middleware)
  });

  return { store, entries, removeListeners };
};

describe('addHistoryUiListeners', () => {
  it('shows « Calcul supprimé » with « Annuler » once a row is deleted (J8)', () => {
    const { store, entries } = setup();

    store.dispatch(deleteHistoryEntry(entries[0].id));

    expect(store.getState().toast.shown).toMatchObject({
      message: 'Calcul supprimé',
      undo: { type: undoHistoryRemoval.type }
    });
  });

  it('shows « Historique effacé » with « Annuler » once the whole history is deleted', () => {
    const { store } = setup();

    store.dispatch(clearHistory());

    expect(store.getState().toast.shown).toMatchObject({
      message: 'Historique effacé',
      undo: { type: undoHistoryRemoval.type }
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

  it('shows no toast once the listeners are removed', () => {
    const { store, entries, removeListeners } = setup();

    removeListeners();
    store.dispatch(deleteHistoryEntry(entries[0].id));

    expect(store.getState().toast.shown).toBeNull();
  });
});
