import type { TypedStartListening } from '@reduxjs/toolkit';

import { hideToast, showToast, type ToastSliceState } from './toastSlice';
import type { ShownToast } from './types';

/** Part of the root state that the listeners of the toast read. */
export interface ToastListenerState {
  /** State of the toast slice. */
  toast: ToastSliceState;
}

/** Parameters of {@link addToastListeners}. */
interface AddToastListenersParams {
  /** `startListening` of the listener middleware of the store. */
  startListening: TypedStartListening<ToastListenerState>;
  /** Gives how long a toast stays, in milliseconds, from the tokens of the design system. */
  readDuration: (toast: ShownToast) => number;
}

/**
 * Adds the listener of the toast to the store (decision 0019): each toast hides once its time is
 * over, and a new toast restarts the time, since it replaces the old one.
 *
 * @returns A function that removes the listener.
 */
export const addToastListeners = ({
  startListening,
  readDuration
}: AddToastListenersParams): (() => void) =>
  startListening({
    actionCreator: showToast,
    effect: async (action, listenerApi) => {
      listenerApi.cancelActiveListeners();
      await listenerApi.delay(readDuration(action.payload));
      listenerApi.dispatch(hideToast(action.payload.id));
    }
  });
