import { createSlice } from '@reduxjs/toolkit';

/** State of the view slice of the history: where it shows. */
export interface HistoryViewSliceState {
  /**
   * Whether the panel beside the body is open, beyond `bp-wide`: open by default, and kept in the
   * storage once the user closes or opens it (J14).
   */
  isPanelOpen: boolean;
  /** Whether the sheet is open, below `bp-wide`: always closed when the page opens. */
  isSheetOpen: boolean;
}

/** Part of the root state that the selectors of this slice read. */
interface HistoryViewRootState {
  /** State of this slice, under the key the store gives it. */
  historyView: HistoryViewSliceState;
}

/** Parameters of {@link createHistoryViewState}. */
interface CreateHistoryViewStateParams {
  /** Whether the panel is open, as the storage keeps it. @default true */
  isPanelOpen?: boolean;
}

/**
 * Creates the state of the slice when the page opens.
 *
 * @returns The state, with the sheet closed.
 */
export const createHistoryViewState = ({
  isPanelOpen = true
}: CreateHistoryViewStateParams = {}): HistoryViewSliceState => ({
  isPanelOpen,
  isSheetOpen: false
});

/**
 * Redux slice of where the history shows (T4): the panel beside the body on desktop, the sheet on
 * a tablet or a phone. A listener of the store keeps the state of the panel in the storage.
 */
export const historyViewSlice = createSlice({
  name: 'historyView',
  initialState: createHistoryViewState(),
  reducers: {
    /** Opens the panel of the desktop, or closes it. */
    toggleHistoryPanel: state => {
      state.isPanelOpen = !state.isPanelOpen;
    },
    /** Opens the sheet of a tablet or a phone. */
    openHistorySheet: state => {
      state.isSheetOpen = true;
    },
    /** Closes the sheet. */
    closeHistorySheet: state => {
      state.isSheetOpen = false;
    }
  }
});

export const { closeHistorySheet, openHistorySheet, toggleHistoryPanel } = historyViewSlice.actions;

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

/** Reducer of the view slice, which the store holds under the `historyView` key. */
export default historyViewSlice.reducer;
