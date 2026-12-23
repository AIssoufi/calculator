import type { PayloadAction } from '@reduxjs/toolkit';

import { createPlainSlice, mergeState } from '../../utils/createPlainSlice';
import { isCalculatorAction } from '../calculator/calculatorSlice';
import type { OpenedExplanation } from '../explanation/types';
import {
  addHistoryEntry,
  clearHistory,
  deleteHistoryEntry,
  replaceHistoryEntries,
  saveHistoryNote,
  selectShownEntries,
  type HistorySliceState
} from './historySlice';
import type { HistoryEntry } from './types';
import { isShownEntry } from './utils/entries';

/** State of the view slice of the history: where it shows, and the note being typed. */
export interface HistoryViewSliceState {
  /**
   * Whether the panel beside the body is open, beyond `bp-wide`: open by default, and kept in the
   * storage once the user closes or opens it (J14).
   */
  isPanelOpen: boolean;
  /** Whether the sheet is open, below `bp-wide`: always closed when the page opens. */
  isSheetOpen: boolean;
  /** Identifier of the calculation whose note is typed in its row, or `null` for none. */
  editingNoteId: string | null;
  /**
   * Identifier of the calculation the last `=` added to the history, while the screen still shows
   * its result, or `null`: the screen offers to add its note, or shows it (Main).
   */
  lastEntryId: string | null;
  /**
   * Whether the import of the history of the device is open: once, at the first sign-in of a device
   * that holds calculations (Import mockup).
   */
  isImportOpen: boolean;
  /**
   * The explanation of the order of the operations, which shows where the history does, or `null`
   * while it is closed (#413).
   */
  explanation: OpenedExplanation | null;
}

/** Part of the root state that the selectors of this slice read. */
interface HistoryViewRootState {
  /** State of this slice, under the key the store gives it. */
  historyView: HistoryViewSliceState;
}

/** Part of the root state that {@link selectLastEntry} reads, with the calculations. */
interface LastEntryRootState extends HistoryViewRootState {
  /** State of the history slice. */
  history: HistorySliceState;
}

/** Parameters of {@link createHistoryViewState}. */
interface CreateHistoryViewStateParams {
  /** Whether the panel is open, as the storage keeps it. @default true */
  isPanelOpen?: boolean;
}

/** Payload of {@link addLastEntryNote}. */
interface AddLastEntryNotePayload {
  /** Whether the layout shows the panel, beyond `bp-wide`, rather than the sheet. */
  inPanel: boolean;
}

/**
 * Creates the state of the slice when the page opens.
 *
 * @returns The state, with the sheet closed and no note typed.
 */
export const createHistoryViewState = ({
  isPanelOpen = true
}: CreateHistoryViewStateParams = {}): HistoryViewSliceState => ({
  isPanelOpen,
  isSheetOpen: false,
  editingNoteId: null,
  lastEntryId: null,
  isImportOpen: false,
  explanation: null
});

/**
 * Closes the field of the note being typed, if any.
 *
 * @param state - State of the slice, which is left as it is.
 * @returns The state without a note being typed.
 */
const closeNoteField = (state: Readonly<HistoryViewSliceState>): HistoryViewSliceState =>
  mergeState({ state, changes: { editingNoteId: null } });

/**
 * Redux slice of where the history shows (T4): the panel beside the body on desktop, the sheet on
 * a tablet or a phone, and the row whose note is typed. A listener of the store keeps the state of
 * the panel in the storage.
 */
export const historyViewSlice = createPlainSlice({
  name: 'historyView',
  initialState: createHistoryViewState(),
  reducers: {
    /**
     * Opens the panel of the desktop, in place of the explanation if it shows there, or closes it
     * with the field of a note it showed.
     */
    toggleHistoryPanel: state => {
      const isPanelOpen = state.explanation !== null || !state.isPanelOpen;
      const editingNoteId = isPanelOpen ? state.editingNoteId : null;

      return mergeState({ state, changes: { isPanelOpen, editingNoteId, explanation: null } });
    },
    /** Opens the explanation in place of the history, whose field of a note closes. */
    openExplanation: (state, action: PayloadAction<OpenedExplanation>) =>
      mergeState({ state, changes: { editingNoteId: null, explanation: action.payload } }),
    /** Closes the explanation: the panel of the desktop shows the history again if it did. */
    closeExplanation: state => mergeState({ state, changes: { explanation: null } }),
    /** Opens the import of the history of the device, which the sync of the account offers. */
    historyImportOpened: state => mergeState({ state, changes: { isImportOpen: true } }),
    /** Closes the import, whatever the user chose. */
    historyImportClosed: state => mergeState({ state, changes: { isImportOpen: false } }),
    /** Opens the sheet of a tablet or a phone. */
    openHistorySheet: state => mergeState({ state, changes: { isSheetOpen: true } }),
    /** Closes the sheet, with the field of a note it showed. */
    closeHistorySheet: state =>
      mergeState({ state, changes: { isSheetOpen: false, editingNoteId: null } }),
    /** Opens the field of the note in the row of a calculation, as « Note » does (`HistRow`). */
    editHistoryNote: (state, action: PayloadAction<string>) =>
      mergeState({ state, changes: { editingNoteId: action.payload } }),
    /** Closes the field of the note without saving it, as Escape does. */
    closeNoteEditor: closeNoteField,
    /**
     * Opens the history, the panel or the sheet, on the field of the note of the last calculation,
     * as the chip « Ajouter une note » under the result does (Main).
     */
    addLastEntryNote: (state, action: PayloadAction<AddLastEntryNotePayload>) => {
      if (state.lastEntryId === null) {
        return state;
      }

      const openPlace = action.payload.inPanel ? { isPanelOpen: true } : { isSheetOpen: true };

      return mergeState({
        state,
        changes: { editingNoteId: state.lastEntryId, explanation: null, ...openPlace }
      });
    }
  },
  extraReducers: builder => {
    builder
      .addCase({
        actionCreator: addHistoryEntry,
        reducer: (state, action) =>
          mergeState({ state, changes: { lastEntryId: action.payload.id, editingNoteId: null } })
      })
      .addCase({ actionCreator: saveHistoryNote, reducer: closeNoteField })
      .addCase({ actionCreator: clearHistory, reducer: closeNoteField })
      .addCase({
        actionCreator: deleteHistoryEntry,
        reducer: (state, action) => {
          const isEditedEntry = action.payload.id === state.editingNoteId;

          return isEditedEntry ? closeNoteField(state) : state;
        }
      })
      // Another tab may have deleted the calculation whose note is being typed.
      .addCase({
        actionCreator: replaceHistoryEntries,
        reducer: (state, action) => {
          const isEditedEntryShown = action.payload.some(
            entry => entry.id === state.editingNoteId && isShownEntry(entry)
          );

          return isEditedEntryShown ? state : closeNoteField(state);
        }
      })
      // Any key, `=` included before it adds its calculation, leaves the result of the last one.
      .addMatcher({
        matcher: isCalculatorAction,
        reducer: state => mergeState({ state, changes: { lastEntryId: null } })
      });
  }
});

export const {
  addLastEntryNote,
  closeExplanation,
  closeHistorySheet,
  closeNoteEditor,
  editHistoryNote,
  historyImportClosed,
  historyImportOpened,
  openExplanation,
  openHistorySheet,
  toggleHistoryPanel
} = historyViewSlice.actions;

/**
 * Selects whether the panel of the desktop shows the history.
 *
 * @param state - Root state of the store.
 * @returns Whether the panel shows beside the body, beyond `bp-wide`: `false` while the explanation
 * takes its place, even if the history comes back after it.
 */
export const selectIsPanelOpen = ({ historyView }: HistoryViewRootState): boolean =>
  historyView.isPanelOpen && historyView.explanation === null;

/**
 * Selects the explanation of the order of the operations.
 *
 * @param state - Root state of the store.
 * @returns What it explains, or `null` while it is closed.
 */
export const selectExplanation = (state: HistoryViewRootState): OpenedExplanation | null =>
  state.historyView.explanation;

/**
 * Selects whether the sheet is open.
 *
 * @param state - Root state of the store.
 * @returns Whether the sheet shows, below `bp-wide`.
 */
export const selectIsSheetOpen = (state: HistoryViewRootState): boolean =>
  state.historyView.isSheetOpen;

/**
 * Selects the calculation whose note is typed in its row.
 *
 * @param state - Root state of the store.
 * @returns Its identifier, or `null` for none.
 */
export const selectEditingNoteId = (state: HistoryViewRootState): string | null =>
  state.historyView.editingNoteId;

/**
 * Selects the calculation the last `=` added, while the screen shows its result and the history
 * still holds it.
 *
 * @param state - Root state of the store.
 * @returns The calculation, or `undefined` for none.
 */
export const selectLastEntry = (state: LastEntryRootState): HistoryEntry | undefined => {
  const { lastEntryId } = state.historyView;

  return lastEntryId === null
    ? undefined
    : selectShownEntries(state).find(entry => entry.id === lastEntryId);
};

/**
 * Selects whether the import of the history of the device is open.
 *
 * @param state - Root state of the store.
 * @returns Whether the dialog « Importer l'historique » shows.
 */
export const selectIsHistoryImportOpen = (state: HistoryViewRootState): boolean =>
  state.historyView.isImportOpen;

/** Reducer of the view slice, which the store holds under the `historyView` key. */
export default historyViewSlice.reducer;
