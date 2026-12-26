import type { TypedStartListening } from '@reduxjs/toolkit';

import { getTexts } from '../language/language';
import { showToast, type ToastSliceState } from '../toast/toastSlice';
import { copyText } from './actions';
import { CLIPBOARD_TEXTS } from './texts';
import type { ClipboardWriter } from './types';

/** Part of the root state that the listeners of the clipboard read. */
export interface ClipboardListenerState {
  /** State of the toast slice. */
  toast: ToastSliceState;
}

/** Parameters of {@link addClipboardListeners}. */
interface AddClipboardListenersParams {
  /** `startListening` of the listener middleware of the store. */
  startListening: TypedStartListening<ClipboardListenerState>;
  /** Clipboard of the browser, or `null` when it offers none, outside a secure context. */
  clipboard: ClipboardWriter | null;
}

/**
 * Adds the listener of the clipboard to the store (decision 0019): a copy writes its text to the
 * clipboard, synchronously during the dispatch, so that the browser sees the press that asked for
 * it, then shows its toast, or « Copie impossible » when the browser refuses or has no clipboard.
 *
 * @param params - `startListening` of the store and the clipboard of the browser.
 * @returns A function that removes the listener.
 */
export const addClipboardListeners = ({
  startListening,
  clipboard
}: AddClipboardListenersParams): (() => void) =>
  startListening({
    actionCreator: copyText,
    effect: async (action, listenerApi) => {
      try {
        if (!clipboard) {
          throw new Error('The browser offers no clipboard.');
        }

        await clipboard.writeText(action.payload.text);
        listenerApi.dispatch(showToast({ message: action.payload.message }));
      } catch {
        const { copyFailedToast } = getTexts(CLIPBOARD_TEXTS);

        listenerApi.dispatch(showToast({ message: copyFailedToast, tone: 'error' }));
      }
    }
  });
