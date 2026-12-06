import { isAnyOf, type TypedStartListening } from '@reduxjs/toolkit';

import {
  type CalculatorSliceState,
  pressAllClear,
  pressClearEntry,
  pressDecimalPoint,
  pressDigit,
  pressEquals,
  pressOperator,
  pressPercent,
  pressToggleSign
} from '../calculator/calculatorSlice';
import { getEffectsRuntime } from './runtime';
import { planEffects } from './utils/planEffects';
import { playEffects } from './utils/playEffects';

/** Part of the root state that the listeners of the effects read. */
export interface EffectsListenerState {
  /** State of the calculator slice. */
  calculator: CalculatorSliceState;
}

/** `startListening` of a listener middleware whose store holds the calculator. */
export type EffectsStartListening = TypedStartListening<EffectsListenerState>;

/** Actions of the keys of the calculator. */
const isKeyAction = isAnyOf(
  pressDigit,
  pressDecimalPoint,
  pressOperator,
  pressEquals,
  pressToggleSign,
  pressPercent,
  pressClearEntry,
  pressAllClear
);

/**
 * Plays the effects of each key action on the engines of the page (decision 0019), from the
 * states of the engine before and after it: a key typed on the keyboard, or later pressed by
 * another participant, plays the same effects as a click. Without mounted canvases, as in the tests
 * of the store, nothing plays.
 *
 * @param startListening - `startListening` of the listener middleware of the store.
 * @returns A function that removes the listener.
 */
export const addEffectsListeners = (startListening: EffectsStartListening): (() => void) =>
  startListening({
    matcher: isKeyAction,
    effect: (action, listenerApi) => {
      const runtime = getEffectsRuntime();

      if (!runtime) {
        return;
      }

      const plan = planEffects({
        action,
        before: listenerApi.getOriginalState().calculator.engine,
        after: listenerApi.getState().calculator.engine
      });

      if (plan) {
        playEffects({ plan, runtime });
      }
    }
  });
