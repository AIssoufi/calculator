import type { UnknownAction } from '@reduxjs/toolkit';

import {
  pressAllClear,
  pressClearEntry,
  pressDecimalPoint,
  pressDigit,
  pressEquals,
  pressOperator,
  pressPercent,
  pressToggleSign
} from '../../calculatorSlice';
import { KEY_IDS } from './constants';

/**
 * Gives the identifier of the key that an action presses (`data-key-id`), from which its effects
 * start, whether the action comes from a click, from the keyboard or from elsewhere. `C` and `AC`
 * are the same key.
 *
 * @param action - Any action of the store.
 * @returns The identifier, or `null` for an action that presses no key.
 *
 * @example
 * getKeyId(pressDigit('7')); // 'digit-7'
 * getKeyId(pressAllClear()); // 'clear'
 */
export const getKeyId = (action: UnknownAction): string | null => {
  if (pressDigit.match(action)) {
    return `${KEY_IDS.digitPrefix}${action.payload}`;
  }

  if (pressOperator.match(action)) {
    return `${KEY_IDS.operatorPrefix}${action.payload}`;
  }

  if (pressDecimalPoint.match(action)) {
    return KEY_IDS.decimalPoint;
  }

  if (pressEquals.match(action)) {
    return KEY_IDS.equals;
  }

  if (pressToggleSign.match(action)) {
    return KEY_IDS.toggleSign;
  }

  if (pressPercent.match(action)) {
    return KEY_IDS.percent;
  }

  const isClearAction = pressClearEntry.match(action) || pressAllClear.match(action);

  return isClearAction ? KEY_IDS.clear : null;
};
