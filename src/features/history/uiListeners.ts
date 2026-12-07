import { isAnyOf, type TypedStartListening } from '@reduxjs/toolkit';

import { reuseResult } from '../calculator/calculatorSlice';
import { EQUALS_KEY_SELECTOR } from '../calculator/constants';
import { hideToast, selectShownToast, showToast, type ToastSliceState } from '../toast/toastSlice';
import { copyHistoryResult, reuseHistoryEntry } from './actions';
import {
  CLEARED_TOAST,
  COPIED_TOAST,
  COPY_FAILED_TOAST,
  DELETED_TOAST,
  NOTE_SAVED_TOAST,
  REUSE_FOCUS_DELAY_MS
} from './constants';
import {
  clearHistory,
  deleteHistoryEntry,
  type HistorySliceState,
  saveHistoryNote,
  undoHistoryRemoval
} from './historySlice';
import type { HistoryStorage } from './types';
import { cleanNote } from './utils/entries';
import { writePanelOpen } from './utils/storage';
import {
  addLastEntryNote,
  closeHistorySheet,
  type HistoryViewSliceState,
  selectIsSheetOpen,
  toggleHistoryPanel
} from './viewSlice';

/** Part of the root state that the listeners of the interface of the history read. */
export interface HistoryUiListenerState {
  /** State of the history slice. */
  history: HistorySliceState;
  /** State of the view slice of the history. */
  historyView: HistoryViewSliceState;
  /** State of the toast slice. */
  toast: ToastSliceState;
}

/** The clipboard of the browser, as far as the history uses it. */
export type HistoryClipboard = Pick<Clipboard, 'writeText'>;

/** Parameters of {@link addHistoryUiListeners}. */
interface AddHistoryUiListenersParams {
  /** `startListening` of the listener middleware of the store. */
  startListening: TypedStartListening<HistoryUiListenerState>;
  /** Storage that keeps whether the panel is open, or `null` to keep it for the visit only. */
  storage: HistoryStorage | null;
  /** Clipboard of the browser, or `null` when it offers none, outside a secure context. */
  clipboard: HistoryClipboard | null;
}

/**
 * Adds the listeners of the interface of the history to the store (decision 0019): the toast of a
 * deletion and of « Tout effacer », with « Annuler » (J8), the copy of a result and its toast, the
 * toast hidden with the sheet (J87), the reuse of a result, the toast of a saved note, and the
 * memory of the panel of the desktop (J14).
 *
 * @returns A function that removes the listeners.
 */
export const addHistoryUiListeners = ({
  startListening,
  storage,
  clipboard
}: AddHistoryUiListenersParams): (() => void) => {
  const removeRemovalToast = startListening({
    matcher: isAnyOf(deleteHistoryEntry, clearHistory),
    effect: (action, listenerApi) => {
      const removedNothing =
        listenerApi.getState().history.lastRemoved ===
        listenerApi.getOriginalState().history.lastRemoved;

      if (removedNothing) {
        return;
      }

      const message = clearHistory.match(action) ? CLEARED_TOAST : DELETED_TOAST;

      listenerApi.dispatch(showToast({ message, undo: undoHistoryRemoval() }));
    }
  });
  const removeCopy = startListening({
    actionCreator: copyHistoryResult,
    effect: async (action, listenerApi) => {
      try {
        if (!clipboard) {
          throw new Error('The browser offers no clipboard.');
        }

        await clipboard.writeText(action.payload);
        listenerApi.dispatch(showToast({ message: COPIED_TOAST }));
      } catch {
        listenerApi.dispatch(showToast({ message: COPY_FAILED_TOAST, tone: 'error' }));
      }
    }
  });
  // The toast of the sheet goes with it: on a phone, the toast of the page would cover « 0 » and
  // « , » (journal J87).
  const removeSheetToast = startListening({
    actionCreator: closeHistorySheet,
    effect: (_action, listenerApi) => {
      const toast = selectShownToast(listenerApi.getState());

      if (toast) {
        listenerApi.dispatch(hideToast(toast.id));
      }
    }
  });
  const removeReuse = startListening({
    actionCreator: reuseHistoryEntry,
    effect: async (action, listenerApi) => {
      listenerApi.dispatch(reuseResult(action.payload.result));

      // On a phone, the sheet covers the screen that shows the reused number (journal J94).
      if (selectIsSheetOpen(listenerApi.getState())) {
        listenerApi.dispatch(closeHistorySheet());
      }

      // `=` then takes the focus, so that Enter computes what follows the reused number rather than
      // pressing « Réutiliser » again or opening the sheet (journal J94).
      await listenerApi.delay(REUSE_FOCUS_DELAY_MS);
      document.querySelector<HTMLElement>(EQUALS_KEY_SELECTOR)?.focus();
    }
  });
  const removeNoteToast = startListening({
    actionCreator: saveHistoryNote,
    effect: (action, listenerApi) => {
      const isNoteKept = cleanNote(action.payload.note) !== '';

      if (isNoteKept) {
        listenerApi.dispatch(showToast({ message: NOTE_SAVED_TOAST }));
      }
    }
  });
  // The chip « Ajouter une note » opens the panel too, which the storage keeps open (J14).
  const removePanelMemory = startListening({
    matcher: isAnyOf(toggleHistoryPanel, addLastEntryNote),
    effect: (_action, listenerApi) => {
      writePanelOpen({ storage, isOpen: listenerApi.getState().historyView.isPanelOpen });
    }
  });

  return () => {
    removeRemovalToast();
    removeCopy();
    removeSheetToast();
    removeReuse();
    removeNoteToast();
    removePanelMemory();
  };
};
