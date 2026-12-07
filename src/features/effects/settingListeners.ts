import type { TypedStartListening } from '@reduxjs/toolkit';

import type { HistoryStorage } from '../history/types';
import { chooseEffectsSetting, type EffectsSliceState } from './effectsSlice';
import { writeEffectsSetting } from './utils/storage';

/** Part of the root state that the listener of the setting reads. */
export interface EffectsSettingListenerState {
  /** State of the effects slice. */
  effects: EffectsSliceState;
}

/** Parameters of {@link addEffectsSettingListeners}. */
interface AddEffectsSettingListenersParams {
  /** `startListening` of the listener middleware of the store. */
  startListening: TypedStartListening<EffectsSettingListenerState>;
  /** Storage the setting is kept in, or `null` to keep it for the visit only. */
  storage: HistoryStorage | null;
}

/**
 * Keeps each setting of the effects chosen in « Réglages » in the storage, for the next visit,
 * where the store reads it back (`readEffectsSetting`). A return to the system, `null`, which no
 * control of the page offers, leaves the stored choice as it is.
 *
 * @returns A function that removes the listener.
 */
export const addEffectsSettingListeners = ({
  startListening,
  storage
}: AddEffectsSettingListenersParams): (() => void) =>
  startListening({
    actionCreator: chooseEffectsSetting,
    effect: (_action, listenerApi) => {
      const { setting } = listenerApi.getState().effects;

      if (setting !== null) {
        writeEffectsSetting({ storage, setting });
      }
    }
  });
