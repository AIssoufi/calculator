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
  pressToggleSign,
  selectHasError,
  showCalculation
} from '../calculator/calculatorSlice';
import { copyResult } from '../calculator/actions';
import { getEffectsRuntime, waitForEffectsRuntime } from './runtime';
import { planComputedEffects, planEffects } from './utils/planEffects';
import { playCopyBurst, playEffects } from './playEffects';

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
 * another participant, plays the same effects as a click. A copy of the result plays a small cyan
 * burst, unless the screen shows an error, which copies nothing. A calculation shown as after `=`,
 * such as the one a shared link opens, plays the effects of a `=` that computes (answer to Q58),
 * once the particle engine has loaded if it has not yet, and only while the screen still shows that
 * calculation: a calculation shown again, or the removal of the listeners, cancels the wait.
 * Without mounted canvases, as in the tests of the store, nothing plays.
 *
 * @param startListening - `startListening` of the listener middleware of the store.
 * @returns A function that removes the listeners.
 */
export const addEffectsListeners = (startListening: EffectsStartListening): (() => void) => {
  const removeKeyEffects = startListening({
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
  const removeCopyBurst = startListening({
    actionCreator: copyResult,
    effect: (action, listenerApi) => {
      const runtime = getEffectsRuntime();
      const hasError = selectHasError(listenerApi.getState());

      if (runtime && !hasError) {
        playCopyBurst({ runtime, origin: action.payload });
      }
    }
  });

  const removeShownEffects = startListening({
    actionCreator: showCalculation,
    effect: async (action, listenerApi) => {
      // A calculation shown again replaces the one that still waits for the engine.
      listenerApi.cancelActiveListeners();

      const shownEngine = action.payload?.engine;

      if (!shownEngine) {
        return;
      }

      const runtime = await listenerApi.pause(waitForEffectsRuntime());
      const isStillShown = listenerApi.getState().calculator.engine === shownEngine;

      if (isStillShown) {
        playEffects({ plan: planComputedEffects(), runtime });
      }
    }
  });

  return () => {
    removeKeyEffects();
    removeCopyBurst();
    removeShownEffects({ cancelActive: true });
  };
};
