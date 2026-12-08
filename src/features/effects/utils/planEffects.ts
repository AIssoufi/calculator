import type { UnknownAction } from '@reduxjs/toolkit';

import {
  pressAllClear,
  pressClearEntry,
  pressDecimalPoint,
  pressDigit,
  pressEquals,
  pressOperator
} from '../../calculator/calculatorSlice';
import { KEY_IDS } from '../../calculator/constants';
import { getKeyId } from '../../calculator/keyIds';
import { getDisplayValue } from '../../calculator/engine';
import { formatFrenchNumber } from '../../calculator/format';
import type { CalculatorState } from '../../calculator/types';
import type { EffectColorName, EffectsPlan, PlannedEffect } from '../types';

/** What {@link planEffects} needs. */
interface PlanEffectsParams {
  /** Action dispatched. */
  action: UnknownAction;
  /** State of the engine before it. */
  before: CalculatorState;
  /** State of the engine after it. */
  after: CalculatorState;
}

/** Effects that need nothing but their recipe. */
const SPRAY: PlannedEffect = { recipe: 'spray' };
const SPARK: PlannedEffect = { recipe: 'spark' };
const RING: PlannedEffect = { recipe: 'ring' };
const EQUALS_BURST: PlannedEffect = { recipe: 'equalsBurst' };
const LINE_CLEAR: PlannedEffect = { recipe: 'lineClear' };
const SHARDS: PlannedEffect = { recipe: 'shards' };

/** Tells whether an action types a digit or the comma: the keys of the digit family. */
const isDigitAction = (action: UnknownAction): boolean =>
  pressDigit.match(action) || pressDecimalPoint.match(action);

/** Gives the color of the wave of a key: the color of its family. */
const getWaveColor = (action: UnknownAction): EffectColorName => {
  if (isDigitAction(action)) {
    return 'cyan';
  }

  if (pressOperator.match(action)) {
    return 'magenta';
  }

  return pressEquals.match(action) ? 'amber' : 'ink';
};

/** Gives the effects of a key press but its wave. */
const planKeyEffects = ({ action, before, after }: PlanEffectsParams): PlannedEffect[] => {
  const hasChanged = before !== after;
  const hasNewError = after.hasError && !before.hasError;

  if (isDigitAction(action)) {
    return hasChanged ? [SPRAY] : [];
  }

  if (pressOperator.match(action)) {
    const ring = before.hasError ? [] : [RING];

    return hasNewError ? [...ring, SHARDS] : ring;
  }

  if (pressEquals.match(action)) {
    const hasComputed = hasChanged && !after.hasError && after.lastOperation !== null;

    if (hasNewError) {
      return [SHARDS];
    }

    return [hasComputed ? LINE_CLEAR : EQUALS_BURST];
  }

  if (pressAllClear.match(action)) {
    const text = formatFrenchNumber(getDisplayValue(before));

    return [SPARK, { recipe: 'dissolve', text, color: before.hasError ? 'red' : 'ink' }];
  }

  if (pressClearEntry.match(action)) {
    return [SPARK];
  }

  const spark = hasChanged ? [SPARK] : [];

  return hasNewError ? [...spark, SHARDS] : spark;
};

/**
 * Plans the effects of a key press, from the table of the design system: a wave in the color of
 * the key on every press; a spray for a digit or the comma that the engine takes; a ring for an
 * operator, unless an error shows; a line cleared under the screen for a `=` that computes, a small
 * amber burst for one that does not; a spark for `C`, `AC`, and `±` or `%` that the engine takes;
 * the dissolution of the number shown for `AC`; shards, which shake the screen, for a new error.
 *
 * @returns The plan, or `null` for an action that presses no key.
 *
 * @example
 * planEffects({ action: pressOperator('+'), before, after });
 * // { keyId: 'operator-+', effects: [{ recipe: 'wave', color: 'magenta' }, { recipe: 'ring' }] }
 */
export const planEffects = ({ action, before, after }: PlanEffectsParams): EffectsPlan | null => {
  const keyId = getKeyId(action);

  if (keyId === null) {
    return null;
  }

  return {
    keyId,
    effects: [
      { recipe: 'wave', color: getWaveColor(action) },
      ...planKeyEffects({ action, before, after })
    ]
  };
};

/**
 * Plans the effects of a calculation that shows as if it had just been computed, such as the one a
 * shared link opens (`SharedCard` guideline, answer to Q58): those of a `=` that computes, the
 * amber wave from `=` and the line cleared under the screen.
 *
 * @returns The plan, from the key `=`.
 */
export const planComputedEffects = (): EffectsPlan => ({
  keyId: KEY_IDS.equals,
  effects: [{ recipe: 'wave', color: getWaveColor(pressEquals()) }, LINE_CLEAR]
});
