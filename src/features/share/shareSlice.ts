import { createAction, createSlice, type PayloadAction } from '@reduxjs/toolkit';

/** State of the share slice: which calculation of the history the Share dialog shows, if any. */
export interface ShareSliceState {
  /** Identifier of the entry of the history the dialog shares; `null` while it is closed. */
  sharedEntryId: string | null;
}

/** The part of the state of the store that the selectors of the share slice read. */
interface ShareRootState {
  share: ShareSliceState;
}

/** State of a page that just opened: no dialog. */
const INITIAL_STATE: ShareSliceState = { sharedEntryId: null };

/**
 * Redux slice of the Share dialog (T5, Share mockup): « Partager le calcul » of a row of the
 * history opens it on that calculation, and it closes with « Fermer », Escape or a press beside it.
 */
export const shareSlice = createSlice({
  name: 'share',
  initialState: INITIAL_STATE,
  reducers: {
    /** Opens the dialog on an entry of the history; an identifier that is not a text is ignored. */
    openShareDialog: (state, action: PayloadAction<string>) => {
      const isEntryId = typeof action.payload === 'string' && action.payload !== '';

      if (!isEntryId) {
        return state;
      }

      return { sharedEntryId: action.payload };
    },
    /** Closes the dialog. */
    closeShareDialog: () => INITIAL_STATE
  }
});

export const { openShareDialog, closeShareDialog } = shareSlice.actions;

/**
 * Tells that the Share dialog failed to load, offline or after a deploy: a listener of the store
 * closes it and says so with a toast that offers to reload the page.
 */
export const reportShareUnavailable = createAction('share/reportUnavailable');

/** Reads the identifier of the entry that the Share dialog shows, `null` while it is closed. */
export const selectSharedEntryId = (state: ShareRootState): string | null =>
  state.share.sharedEntryId;

export default shareSlice.reducer;
