import type { TypedStartListening } from '@reduxjs/toolkit';

import { reloadPage } from '../history/actions';
import { RELOAD_LABEL } from '../history/constants';
import { showToast, type ToastSliceState } from '../toast/toastSlice';
import { SHARE_UNAVAILABLE_TOAST } from './constants';
import { closeShareDialog, reportShareUnavailable, type ShareSliceState } from './shareSlice';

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
}

/**
 * Adds the listener of the Share dialog: a dialog that fails to load closes, and the toast
 * « Partage indisponible · Recharger » says so. The listener of the clipboard copies its texts.
 *
 * @param params - `startListening` of the store.
 * @returns A function that removes the listener.
 */
export const addShareListeners = ({ startListening }: AddShareListenersParams): (() => void) =>
  startListening({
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
