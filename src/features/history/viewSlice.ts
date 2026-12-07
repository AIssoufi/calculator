import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { isCalculatorAction } from '../calculator/calculatorSlice';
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
  lastEntryId: null
});

/**
 * Redux slice of where the history shows (T4): the panel beside the body on desktop, the sheet on
 * a tablet or a phone, and the row whose note is typed. A listener of the store keeps the state of
 * the panel in the storage.
 */
export const historyViewSlice = createSlice({
  name: 'historyView',
  initialState: createHistoryViewState(),
  reducers: {
    /** Opens the panel of the desktop, or closes it with the field of a note it showed. */
    toggleHistoryPanel: state => {
      state.isPanelOpen = !state.isPanelOpen;

      if (!state.isPanelOpen) {
        state.editingNoteId = null;
      }
    },
    /** Opens the sheet of a tablet or a phone. */
    openHistorySheet: state => {
      state.isSheetOpen = true;
    },
    /** Closes the sheet, with the field of a note it showed. */
    closeHistorySheet: state => {
      state.isSheetOpen = false;
      state.editingNoteId = null;
    },
    /** Opens the field of the note in the row of a calculation, as « Note » does (`HistRow`). */
    editHistoryNote: (state, action: PayloadAction<string>) => {
      state.editingNoteId = action.payload;
    },
    /** Closes the field of the note without saving it, as Escape does. */
    closeNoteEditor: state => {
      state.editingNoteId = null;
    },
    /**
     * Opens the history, the panel or the sheet, on the field of the note of the last calculation,
     * as the chip « Ajouter une note » under the result does (Main).
     */
    addLastEntryNote: (state, action: PayloadAction<AddLastEntryNotePayload>) => {
      if (state.lastEntryId === null) {
        return;
      }

      state.editingNoteId = state.lastEntryId;

      if (action.payload.inPanel) {
        state.isPanelOpen = true;
      } else {
        state.isSheetOpen = true;
      }
    }
  },
  extraReducers: builder => {
    builder
      .addCase(addHistoryEntry, (state, action) => {
        state.lastEntryId = action.payload.id;
        state.editingNoteId = null;
      })
      .addCase(saveHistoryNote, state => {
        state.editingNoteId = null;
      })
      .addCase(clearHistory, state => {
        state.editingNoteId = null;
      })
      .addCase(deleteHistoryEntry, (state, action) => {
        if (action.payload.id === state.editingNoteId) {
          state.editingNoteId = null;
        }
      })
      // Another tab may have deleted the calculation whose note is being typed.
      .addCase(replaceHistoryEntries, (state, action) => {
        const isEditedEntryShown = action.payload.some(
          entry => entry.id === state.editingNoteId && isShownEntry(entry)
        );

        if (!isEditedEntryShown) {
          state.editingNoteId = null;
        }
      })
      // Any key, `=` included before it adds its calculation, leaves the result of the last one.
      .addMatcher(isCalculatorAction, state => {
        state.lastEntryId = null;
      });
  }
});

export const {
  addLastEntryNote,
  closeHistorySheet,
  closeNoteEditor,
  editHistoryNote,
  openHistorySheet,
  toggleHistoryPanel
} = historyViewSlice.actions;

/**
 * Selects whether the panel of the desktop is open.
 *
 * @param state - Root state of the store.
 * @returns Whether the panel shows beside the body, beyond `bp-wide`.
 */
export const selectIsPanelOpen = (state: HistoryViewRootState): boolean =>
  state.historyView.isPanelOpen;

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

/** Reducer of the view slice, which the store holds under the `historyView` key. */
export default historyViewSlice.reducer;
