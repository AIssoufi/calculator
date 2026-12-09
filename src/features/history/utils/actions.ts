import { isAnyOf } from '@reduxjs/toolkit';

import {
  addHistoryEntry,
  clearHistory,
  deleteHistoryEntry,
  pinHistoryEntry,
  saveHistoryNote,
  undoHistoryRemoval
} from '../historySlice';

/**
 * Tells whether an action is a change of the user to the history: a calculation, a note, a pin,
 * a deletion, « Tout effacer » or « Annuler ». The history is written to the storage after each,
 * and the sync queues the entries it changed; the entries another tab or a sync wrote are none.
 *
 * @example
 * isUserHistoryChange(clearHistory({ now })); // true
 * isUserHistoryChange(replaceHistoryEntries([])); // false
 */
export const isUserHistoryChange = isAnyOf(
  addHistoryEntry,
  saveHistoryNote,
  pinHistoryEntry,
  deleteHistoryEntry,
  clearHistory,
  undoHistoryRemoval
);
