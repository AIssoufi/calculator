import type { PayloadAction } from '@reduxjs/toolkit';

import { createPlainSlice, mergeState } from '../../utils/createPlainSlice';
import type { Language } from '../language/types';
import type { ShownToast, ToastAction, ToastTone } from './types';

/** State of the toast slice. */
export interface ToastSliceState {
  /** Toast on the screen, or `null`: a single toast at a time, the new one replacing the old. */
  shown: ShownToast | null;
}

/** Part of the root state that the selectors of this slice read. */
interface ToastRootState {
  /** State of this slice, under the key the store gives it. */
  toast: ToastSliceState;
}

/** Parameters of {@link showToast}. */
interface ShowToastParams {
  /** Text of the toast. */
  message: string;
  /** Tone of the toast. @default 'success' */
  tone?: ToastTone;
  /** Button of the toast, such as « Annuler »; none by default. */
  action?: ToastAction | null;
  /** Language of the toast, when it is not the one of the page. @default the one of the page */
  lang?: Language;
}

/** Number of the last toast shown, which numbers the next one. */
let lastToastId = 0;

/**
 * Redux slice of the toast of the page (`Toast` guideline): one at a time, which a listener of the
 * store hides after `dur-toast`, or `dur-undo` when it offers an action, such as « Annuler ».
 */
export const toastSlice = createPlainSlice({
  name: 'toast',
  initialState: { shown: null } as ToastSliceState,
  reducers: {
    /** Shows a toast, in place of the one on the screen. */
    showToast: {
      reducer: (state, action: PayloadAction<ShownToast>) =>
        mergeState({ state, changes: { shown: action.payload } }),
      prepare: ({ message, tone = 'success', action = null, lang }: ShowToastParams) => {
        lastToastId += 1;

        return { payload: { id: lastToastId, message, tone, action, lang } };
      }
    },
    /** Hides a toast, unless another one replaced it already. */
    hideToast: (state, action: PayloadAction<number>) => {
      const isShownToast = state.shown?.id === action.payload;

      return isShownToast ? mergeState({ state, changes: { shown: null } }) : state;
    }
  }
});

export const { hideToast, showToast } = toastSlice.actions;

/**
 * Selects the toast on the screen.
 *
 * @param state - Root state of the store.
 * @returns The toast, or `null` when none shows.
 */
export const selectShownToast = (state: ToastRootState): ShownToast | null => state.toast.shown;

/** Reducer of the toast slice, which the store holds under the `toast` key. */
export default toastSlice.reducer;
