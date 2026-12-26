import { isAnyOf, type TypedStartListening } from '@reduxjs/toolkit';

import { reuseResult } from '../calculator/calculatorSlice';
import { EQUALS_KEY_SELECTOR } from '../calculator/constants';
import { getTexts } from '../language/language';
import { showUnavailableToast } from '../toast/actions';
import { hideToast, selectShownToast, showToast, type ToastSliceState } from '../toast/toastSlice';
import { reloadPage, reportHistoryUnavailable, reuseHistoryEntry } from './actions';
import { REUSE_FOCUS_DELAY_MS } from './constants';
import {
  clearHistory,
  deleteHistoryEntry,
  type HistorySliceState,
  saveHistoryNote,
  undoHistoryRemoval
} from './historySlice';
import { HISTORY_TEXTS } from './texts';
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

/** Parameters of {@link addHistoryUiListeners}. */
interface AddHistoryUiListenersParams {
  /** `startListening` of the listener middleware of the store. */
  startListening: TypedStartListening<HistoryUiListenerState>;
  /** Storage that keeps whether the panel is open, or `null` to keep it for the visit only. */
  storage: HistoryStorage | null;
  /** Reloads the page, as `location.reload` does. */
  reload: () => void;
}

/**
 * Adds the listeners of the interface of the history to the store (decision 0019): the toast of a
 * deletion and of « Tout effacer », with « Annuler », the toast hidden with the sheet, the reuse of
 * a result, the toast of a saved note, the toast of a history that does not load, whose
 * « Recharger » reloads the page, and the memory of the panel of the desktop.
 *
 * @returns A function that removes the listeners.
 */
export const addHistoryUiListeners = ({
  startListening,
  storage,
  reload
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

      const { clearedToast, deletedToast, undo } = getTexts(HISTORY_TEXTS);
      const message = clearHistory.match(action) ? clearedToast : deletedToast;

      listenerApi.dispatch(
        showToast({ message, action: { label: undo, dispatched: undoHistoryRemoval() } })
      );
    }
  });
  // The toast of the sheet goes with it: on a phone, the toast of the page would cover « 0 » and
  // « , ».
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
      const { result, resultFullValue, isResultRounded } = action.payload;

      listenerApi.dispatch(
        reuseResult({ value: result, fullValue: resultFullValue, isRounded: isResultRounded })
      );

      // On a phone, the sheet covers the screen that shows the reused number.
      if (selectIsSheetOpen(listenerApi.getState())) {
        listenerApi.dispatch(closeHistorySheet());
      }

      // `=` then takes the focus, so that Enter computes what follows the reused number rather than
      // pressing « Réutiliser » again or opening the sheet.
      await listenerApi.delay(REUSE_FOCUS_DELAY_MS);
      document.querySelector<HTMLElement>(EQUALS_KEY_SELECTOR)?.focus();
    }
  });
  const removeNoteToast = startListening({
    actionCreator: saveHistoryNote,
    effect: (action, listenerApi) => {
      const isNoteKept = cleanNote(action.payload.note) !== '';

      if (isNoteKept) {
        listenerApi.dispatch(showToast({ message: getTexts(HISTORY_TEXTS).noteSavedToast }));
      }
    }
  });
  // The chip « Ajouter une note » opens the panel too, which the storage keeps open.
  const removePanelMemory = startListening({
    matcher: isAnyOf(toggleHistoryPanel, addLastEntryNote),
    effect: (_action, listenerApi) => {
      writePanelOpen({ storage, isOpen: listenerApi.getState().historyView.isPanelOpen });
    }
  });
  // The browser keeps the failure of a module until the page reloads: the toast says so each time
  // the history fails to show, and its action reloads the page.
  const removeUnavailableToast = startListening({
    actionCreator: reportHistoryUnavailable,
    effect: (_action, listenerApi) => {
      listenerApi.dispatch(showUnavailableToast(getTexts(HISTORY_TEXTS).unavailableToast));
    }
  });
  const removeReload = startListening({
    actionCreator: reloadPage,
    effect: () => {
      reload();
    }
  });

  return () => {
    removeRemovalToast();
    removeSheetToast();
    removeReuse();
    removeNoteToast();
    removePanelMemory();
    removeUnavailableToast();
    removeReload();
  };
};
