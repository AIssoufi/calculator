import type { TypedStartListening } from '@reduxjs/toolkit';

import { getTexts } from '../language/language';
import { showUnavailableToast } from '../toast/actions';
import type { ToastSliceState } from '../toast/toastSlice';
import {
  closeSettingsPanel,
  reportSettingsUnavailable,
  type SettingsSliceState
} from './settingsSlice';
import { SETTINGS_TEXTS } from './texts';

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
      listenerApi.dispatch(showUnavailableToast(getTexts(SETTINGS_TEXTS).unavailableToast));
    }
  });
