import { isAnyOf, type TypedStartListening, type UnknownAction } from '@reduxjs/toolkit';

import { type CalculatorSliceState, pressEquals } from '../calculator/calculatorSlice';
import historyReducer, {
  addHistoryEntry,
  clearHistory,
  deleteHistoryEntry,
  type HistorySliceState,
  replaceHistoryEntries,
  saveHistoryNote,
  pinHistoryEntry,
  undoHistoryRemoval
} from './historySlice';
import type { HistoryEntry, HistoryStorage } from './types';
import { getRecordedCalculation } from './utils/recording';
import { isNewerHistoryFormat, parseHistory, readHistoryText, writeHistory } from './utils/storage';

/** Part of the root state that the listeners of the history read. */
export interface HistoryListenerState {
  /** State of the calculator slice. */
  calculator: CalculatorSliceState;
  /** State of the history slice. */
  history: HistorySliceState;
}

/** `startListening` of a listener middleware whose store holds the calculator and the history. */
export type HistoryStartListening = TypedStartListening<HistoryListenerState>;

/** Parameters of {@link addHistoryListeners}. */
interface AddHistoryListenersParams {
  /** `startListening` of the listener middleware of the store. */
  startListening: HistoryStartListening;
  /** Storage the history is written to, or `null` to keep it in memory only, as in the tests. */
  storage: HistoryStorage | null;
}

/** Actions that change the history, after which it is written to the storage. */
const isHistoryChange = isAnyOf(
  addHistoryEntry,
  saveHistoryNote,
  pinHistoryEntry,
  deleteHistoryEntry,
  clearHistory,
  undoHistoryRemoval
);

/** Parameters of {@link applyToStoredHistory}. */
interface ApplyToStoredHistoryParams {
  /** Change made in this tab. */
  action: UnknownAction;
  /** Text of the history that another tab stored since this tab last read or wrote it. */
  storedText: string;
  /** What « Annuler » puts back in this tab, before the change, which an undo applies again. */
  lastRemoved: HistorySliceState['lastRemoved'];
}

/**
 * Applies a change made in this tab to the history another tab stored meanwhile, rather than to
 * the history this tab knew: a tab that missed the writes of another, such as a tab brought back
 * from the cache of the browser by its back button, then erases none of its calculations. The
 * actions carry their identifiers, their dates and the pin chosen, so they give the same entries a
 * second time.
 *
 * @returns The entries after the change.
 */
const applyToStoredHistory = ({
  action,
  storedText,
  lastRemoved
}: ApplyToStoredHistoryParams): HistoryEntry[] =>
  historyReducer(
    {
      entries: parseHistory({ text: storedText, now: Date.now() }),
      lastRemoved,
      sessionRecording: null,
      sessionAuthorNames: {}
    },
    action
  ).entries;

/**
 * Adds the listeners of the history to the store (decision 0019): each `=` that applies an
 * operator adds its calculation to the history, with the author of this browser in a shared
 * session whose connection is lost, and none while the session is online, which records its
 * results itself; each change of the history is written to the storage. When another tab wrote
 * the storage since this one last read or wrote it, the change applies to what that tab stored. A
 * storage that is full or refused keeps the history of the visit in memory, and a history stored
 * in a newer format is never written over.
 *
 * @returns A function that removes the listeners.
 */
export const addHistoryListeners = ({
  startListening,
  storage
}: AddHistoryListenersParams): (() => void) => {
  // Text of the storage that this tab last read or wrote: any other text there was written since
  // by another tab. The store reads the same text when it starts.
  let knownText = readHistoryText(storage);

  const removeRecording = startListening({
    actionCreator: pressEquals,
    effect: (_action, listenerApi) => {
      const calculation = getRecordedCalculation({
        before: listenerApi.getOriginalState().calculator.engine,
        after: listenerApi.getState().calculator.engine,
        expression: listenerApi.getState().calculator.expression
      });

      const { sessionRecording } = listenerApi.getState().history;
      const isRecordedBySession = sessionRecording?.isOnline === true;

      if (calculation === null || isRecordedBySession) {
        return;
      }

      listenerApi.dispatch(
        addHistoryEntry(
          sessionRecording === null
            ? calculation
            : { ...calculation, author: sessionRecording.author }
        )
      );
    }
  });
  const removeSaving = startListening({
    matcher: isHistoryChange,
    effect: (action, listenerApi) => {
      const storedText = readHistoryText(storage);

      if (isNewerHistoryFormat(storedText)) {
        return;
      }

      const anotherTabWrote = storedText !== null && storedText !== knownText;

      if (anotherTabWrote) {
        const { lastRemoved } = listenerApi.getOriginalState().history;

        // What « Annuler » puts back stays what this tab removed, the entries the user saw go,
        // even when another tab had removed them already.
        listenerApi.dispatch(
          replaceHistoryEntries(applyToStoredHistory({ action, storedText, lastRemoved }))
        );
      }

      const writtenText = writeHistory({
        storage,
        entries: listenerApi.getState().history.entries
      });

      if (writtenText !== null) {
        knownText = writtenText;
      }
    }
  });

  return () => {
    removeRecording();
    removeSaving();
  };
};
