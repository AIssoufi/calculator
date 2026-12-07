import type { TypedStartListening } from '@reduxjs/toolkit';

import { reloadPage } from '../history/actions';
import { RELOAD_LABEL } from '../history/constants';
import { showToast, type ToastSliceState } from '../toast/toastSlice';
import { SETTINGS_UNAVAILABLE_TOAST } from './constants';
import {
  closeSettingsPanel,
  reportSettingsUnavailable,
  type SettingsSliceState
} from './settingsSlice';

/** The part of the state of the store that the listeners of the settings slice read. */
export interface SettingsListenerState {
  /** State of the settings slice. */
  settings: SettingsSliceState;
  /** State of the toast slice. */
  toast: ToastSliceState;
}

/** Parameters of {@link addSettingsListeners}. */
interface AddSettingsListenersParams {
  /** `startListening` of the listener middleware of the store. */
  startListening: TypedStartListening<SettingsListenerState>;
}

/**
 * Adds the listener of the Settings panel: a panel that fails to load closes, and the toast
 * « Réglages indisponibles · Recharger » says so.
 *
 * @returns A function that removes the listener.
 */
export const addSettingsListeners = ({
  startListening
}: AddSettingsListenersParams): (() => void) =>
  startListening({
    actionCreator: reportSettingsUnavailable,
    effect: (_action, listenerApi) => {
      listenerApi.dispatch(closeSettingsPanel());
      listenerApi.dispatch(
        showToast({
          message: SETTINGS_UNAVAILABLE_TOAST,
          tone: 'error',
          action: { label: RELOAD_LABEL, dispatched: reloadPage() }
        })
      );
    }
  });
