import type { TypedStartListening } from '@reduxjs/toolkit';

import { reloadPage } from '../history/actions';
import { COPY_FAILED_TOAST, RELOAD_LABEL } from '../history/constants';
import type { HistoryClipboard } from '../history/uiListeners';
import { showToast, type ToastSliceState } from '../toast/toastSlice';
import { SHARE_UNAVAILABLE_TOAST } from './constants';
import {
  closeShareDialog,
  copyShareContent,
  reportShareUnavailable,
  type ShareSliceState
} from './shareSlice';

/** The part of the state of the store that the listeners of the share slice read. */
export interface ShareListenerState {
  /** State of the share slice. */
  share: ShareSliceState;
  /** State of the toast slice. */
  toast: ToastSliceState;
}

/** Parameters of {@link addShareListeners}. */
interface AddShareListenersParams {
  /** `startListening` of the listener middleware of the store. */
  startListening: TypedStartListening<ShareListenerState>;
  /** Clipboard of the browser, or `null` when it offers none, outside a secure context. */
  clipboard: HistoryClipboard | null;
}

/**
 * Adds the listeners of the Share dialog: a copy writes its text to the clipboard and shows its
 * toast, « Lien copié » or « Copié », or « Copie impossible » when the browser refuses; a dialog
 * that fails to load closes, and the toast « Partage indisponible · Recharger » says so.
 *
 * @param params - `startListening` of the store and the clipboard of the browser.
 * @returns A function that removes the listeners.
 */
export const addShareListeners = ({
  startListening,
  clipboard
}: AddShareListenersParams): (() => void) => {
  const removeCopy = startListening({
    actionCreator: copyShareContent,
    effect: async (action, listenerApi) => {
      try {
        if (!clipboard) {
          throw new Error('The browser offers no clipboard.');
        }

        await clipboard.writeText(action.payload.text);
        listenerApi.dispatch(showToast({ message: action.payload.message }));
      } catch {
        listenerApi.dispatch(showToast({ message: COPY_FAILED_TOAST, tone: 'error' }));
      }
    }
  });
  const removeUnavailable = startListening({
    actionCreator: reportShareUnavailable,
    effect: (_action, listenerApi) => {
      listenerApi.dispatch(closeShareDialog());
      listenerApi.dispatch(
        showToast({
          message: SHARE_UNAVAILABLE_TOAST,
          tone: 'error',
          action: { label: RELOAD_LABEL, dispatched: reloadPage() }
        })
      );
    }
  });

  return () => {
    removeCopy();
    removeUnavailable();
  };
};
