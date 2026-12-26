import type { UnknownAction } from '@reduxjs/toolkit';

import {
  pressDecimalPoint,
  pressDigit,
  pressEquals,
  pressOperator,
  pressPercent,
  pressToggleSign
} from '../../calculatorSlice';
import { DECIMAL_COMMA, DECIMAL_POINT, DISPLAY_OPERATOR_SYMBOLS, OPERATORS } from '../../constants';
import type { KeyNames } from '../../texts';
import type { Operator } from '../../types';
import type { KeyFamily } from './Key';

/** A key of the keypad, but the clear key, whose label and action follow the engine. */
export interface KeyDefinition {
  /** Text shown on the key; none for the decimal key, which shows the mark of the language. */
  label?: string;
  /** Its name for screen readers in the texts, for a label that is a symbol; the label otherwise. */
  name?: keyof KeyNames;
  /** Family of the key, which gives its color. */
  family: KeyFamily;
  /** Action that a press dispatches. */
  action: UnknownAction;
  /** Values of `KeyboardEvent.key` that press it. */
  shortcuts?: readonly string[];
  /** Operator of an operator key, which shows it armed while it waits for its operand. */
  operator?: Operator;
  /** Whether it spans two columns. */
  isWide?: boolean;
}

/** Label of the clear key that resets everything. */
export const ALL_CLEAR_LABEL = 'AC';

/** Label of the clear key while there is an entry, a result or an error to clear. */
export const CLEAR_ENTRY_LABEL = 'C';

/** Keys that press the clear key, which clears the entry first, then everything. */
export const CLEAR_SHORTCUTS: readonly string[] = Object.freeze(['Escape', 'Backspace']);

/** Label of the percent key, which is also the value of `KeyboardEvent.key` that presses it. */
export const PERCENT_LABEL = '%';

/** Label of the equals key, which is also the value of `KeyboardEvent.key` that presses it. */
export const EQUALS_LABEL = '=';

/**
 * The keys after the clear key, in reading order, which is also the order of Tab: row by row, four
 * keys a row, the `0` on two columns. The operators show the division sign, the multiplication sign
 * and the minus sign U+2212, and are pressed by `/`, `*`, `-` and `+`; the decimal key is
 * pressed by `.` or `,` in every language.
 */
export const KEYS: readonly KeyDefinition[] = Object.freeze([
  { label: '±', name: 'toggleSign', family: 'fn', action: pressToggleSign() },
  {
    label: PERCENT_LABEL,
    name: 'percent',
    family: 'fn',
    action: pressPercent(),
    shortcuts: [PERCENT_LABEL]
  },
  {
    label: DISPLAY_OPERATOR_SYMBOLS[OPERATORS.DIVIDE],
    name: 'divide',
    family: 'op',
    action: pressOperator(OPERATORS.DIVIDE),
    shortcuts: [OPERATORS.DIVIDE],
    operator: OPERATORS.DIVIDE
  },
  { label: '7', family: 'digit', action: pressDigit('7'), shortcuts: ['7'] },
  { label: '8', family: 'digit', action: pressDigit('8'), shortcuts: ['8'] },
  { label: '9', family: 'digit', action: pressDigit('9'), shortcuts: ['9'] },
  {
    label: DISPLAY_OPERATOR_SYMBOLS[OPERATORS.MULTIPLY],
    name: 'multiply',
    family: 'op',
    action: pressOperator(OPERATORS.MULTIPLY),
    shortcuts: [OPERATORS.MULTIPLY],
    operator: OPERATORS.MULTIPLY
  },
  { label: '4', family: 'digit', action: pressDigit('4'), shortcuts: ['4'] },
  { label: '5', family: 'digit', action: pressDigit('5'), shortcuts: ['5'] },
  { label: '6', family: 'digit', action: pressDigit('6'), shortcuts: ['6'] },
  {
    label: DISPLAY_OPERATOR_SYMBOLS[OPERATORS.SUBTRACT],
    name: 'subtract',
    family: 'op',
    action: pressOperator(OPERATORS.SUBTRACT),
    shortcuts: [OPERATORS.SUBTRACT],
    operator: OPERATORS.SUBTRACT
  },
  { label: '1', family: 'digit', action: pressDigit('1'), shortcuts: ['1'] },
  { label: '2', family: 'digit', action: pressDigit('2'), shortcuts: ['2'] },
  { label: '3', family: 'digit', action: pressDigit('3'), shortcuts: ['3'] },
  {
    label: DISPLAY_OPERATOR_SYMBOLS[OPERATORS.ADD],
    name: 'add',
    family: 'op',
    action: pressOperator(OPERATORS.ADD),
    shortcuts: [OPERATORS.ADD],
    operator: OPERATORS.ADD
  },
  { label: '0', family: 'digit', action: pressDigit('0'), shortcuts: ['0'], isWide: true },
  {
    name: 'decimalMark',
    family: 'digit',
    action: pressDecimalPoint(),
    shortcuts: [DECIMAL_POINT, DECIMAL_COMMA]
  },
  {
    label: EQUALS_LABEL,
    name: 'equals',
    family: 'eq',
    action: pressEquals(),
    shortcuts: [EQUALS_LABEL, 'Enter']
  }
]);
