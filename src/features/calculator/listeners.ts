import type { TypedStartListening } from '@reduxjs/toolkit';

import { copyText } from '../clipboard/actions';
import { CLIPBOARD_TEXTS } from '../clipboard/texts';
import { getTexts } from '../language/language';
import { copyResult } from './actions';
import { type CalculatorSliceState, selectDisplayValue, selectHasError } from './calculatorSlice';
import { formatCopiedNumber } from './format';

/** Part of the root state that the listeners of the screen read. */
export interface ScreenListenerState {
  /** State of the calculator slice. */
  calculator: CalculatorSliceState;
}

/**
 * Adds the listener of the screen to the store (decision 0019): a copy of the result copies it as a
 * spreadsheet reads it back, `1250,75` for `1 250,75`, or `1250.75` in English, through the
 * clipboard, which says « Copié ». An error has no number to copy, and copies nothing.
 *
 * @param startListening - `startListening` of the listener middleware of the store.
 * @returns A function that removes the listener.
 */
export const addScreenListeners = (
  startListening: TypedStartListening<ScreenListenerState>
): (() => void) =>
  startListening({
    actionCreator: copyResult,
    effect: (_action, listenerApi) => {
      const state = listenerApi.getState();

      if (selectHasError(state)) {
        return;
      }

      const text = formatCopiedNumber(selectDisplayValue(state));

      listenerApi.dispatch(copyText({ text, message: getTexts(CLIPBOARD_TEXTS).copiedToast }));
    }
  });
