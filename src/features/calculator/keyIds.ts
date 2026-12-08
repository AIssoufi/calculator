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
} from './calculatorSlice';
import { ALL_KEY_IDS, KEY_IDS } from './constants';
import type { Digit, KeyId, Operator } from './types';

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

/** Parameters of {@link getKeyAction}. */
interface GetKeyActionParams {
  /** Identifier of the key pressed. */
  keyId: KeyId;
  /**
   * Whether the engine has an entry, a result or an error to clear, as `canClearEntry` of the
   * engine says: the clear key then reads C, and AC otherwise.
   */
  canClearEntry: boolean;
}

/**
 * Tells whether a value is the identifier of one of the 19 keys of the keypad, such as a key press
 * received from another participant of a shared session.
 *
 * @param value - Any value.
 * @returns `false` for anything else, such as `'digit-12'`, `'operator-x'` or `7`.
 */
export const isKeyId = (value: unknown): value is KeyId =>
  typeof value === 'string' && (ALL_KEY_IDS as readonly string[]).includes(value);

/**
 * Gives the action that a press of a key dispatches, the converse of {@link getKeyId}: a shared
 * session receives the identifier of a key and applies its action to its own state, with the
 * reducer of the calculator. The clear key clears the entry while the engine allows it, and
 * everything otherwise, as the keypad does from the same state.
 *
 * @returns The action of the key.
 * @example
 * getKeyAction({ keyId: 'digit-7', canClearEntry: false }); // pressDigit('7')
 * getKeyAction({ keyId: 'clear', canClearEntry: true }); // pressClearEntry()
 */
export const getKeyAction = ({ keyId, canClearEntry }: GetKeyActionParams): UnknownAction => {
  if (keyId.startsWith(KEY_IDS.digitPrefix)) {
    return pressDigit(keyId.slice(KEY_IDS.digitPrefix.length) as Digit);
  }

  if (keyId.startsWith(KEY_IDS.operatorPrefix)) {
    return pressOperator(keyId.slice(KEY_IDS.operatorPrefix.length) as Operator);
  }

  switch (keyId) {
    case KEY_IDS.decimalPoint:
      return pressDecimalPoint();
    case KEY_IDS.equals:
      return pressEquals();
    case KEY_IDS.toggleSign:
      return pressToggleSign();
    case KEY_IDS.percent:
      return pressPercent();
    default:
      return canClearEntry ? pressClearEntry() : pressAllClear();
  }
};
