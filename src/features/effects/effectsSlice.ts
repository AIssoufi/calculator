import type { PayloadAction } from '@reduxjs/toolkit';

import { createPlainSlice, mergeState } from '../../utils/createPlainSlice';
import type { EffectsSetting } from './types';
import { isEffectsSetting } from './utils/intensity';

/**
 * State of the effects slice: the setting chosen, or `null` while none is, so that the effects
 * follow the system, Plein by default and Désactivés when it asks for less motion (design system
 * README, « Particules et mouvement »). « Effets » of the Settings panel chooses it, and a listener
 * of the store keeps it in the storage, which the store reads back at the next visit.
 */
export interface EffectsSliceState {
  /** Setting chosen: Plein, Doux or Désactivés; `null` follows the system. */
  setting: EffectsSetting | null;
}

/** Part of the root state that the selectors of this slice read. */
interface EffectsRootState {
  /** State of this slice, under the key the store gives it. */
  effects: EffectsSliceState;
}

/** State of the slice before any choice: the effects follow the system. */
const INITIAL_EFFECTS_STATE: EffectsSliceState = { setting: null };

/** Redux slice of the setting of the effects. */
export const effectsSlice = createPlainSlice({
  name: 'effects',
  initialState: INITIAL_EFFECTS_STATE,
  reducers: {
    /** Chooses a setting, or `null` to follow the system again; ignores any other value. */
    chooseEffectsSetting: (state, action: PayloadAction<EffectsSetting | null>) => {
      const isKnownChoice = action.payload === null || isEffectsSetting(action.payload);

      return isKnownChoice ? mergeState({ state, changes: { setting: action.payload } }) : state;
    }
  }
});

export const { chooseEffectsSetting } = effectsSlice.actions;

/**
 * Selects the setting of the effects.
 *
 * @param state - Root state of the store.
 * @returns The setting chosen, or `null` while the effects follow the system.
 */
export const selectEffectsSetting = (state: EffectsRootState): EffectsSetting | null =>
  state.effects.setting;

/** Reducer of the effects slice, which the store holds under the `effects` key. */
export default effectsSlice.reducer;
