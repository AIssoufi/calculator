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
import type { Operator } from '../../types';
import type { KeyFamily } from './Key';

/** A key of the keypad, but the clear key, whose label and action follow the engine. */
export interface KeyDefinition {
  /** Text shown on the key, also the React key of its element. */
  label: string;
  /** Name read by screen readers, for a label that is a symbol; the label otherwise. */
  name?: string;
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

/** The clear key that resets everything: its label, and its name read by screen readers. */
export const ALL_CLEAR_KEY = Object.freeze({ label: 'AC', name: 'AC, tout effacer' });

/**
 * The clear key while there is an entry, a result or an error to clear. Its name, like the one of
 * {@link ALL_CLEAR_KEY}, starts with the label so that a voice command can say it.
 */
export const CLEAR_ENTRY_KEY = Object.freeze({ label: 'C', name: 'C, effacer la saisie' });

/** Keys that press the clear key, which clears the entry first, then everything. */
export const CLEAR_SHORTCUTS: readonly string[] = Object.freeze(['Escape', 'Backspace']);

/**
 * Identifiers of the keys in the page (`data-key-id`), from which the effects of a press start: a
 * digit is `digit-7`, an operator `operator-+`, with the value of its action.
 */
export const KEY_IDS = Object.freeze({
  digitPrefix: 'digit-',
  operatorPrefix: 'operator-',
  decimalPoint: 'decimal-point',
  equals: 'equals',
  toggleSign: 'toggle-sign',
  percent: 'percent',
  clear: 'clear'
});

/**
 * The keys after the clear key, in reading order, which is also the order of Tab: row by row, four
 * keys a row, the `0` on two columns. The operators show the division sign, the multiplication sign
 * and the minus sign U+2212, and are pressed by `/`, `*`, `-` and `+`; the comma is the decimal
 * point, pressed by `.` or `,`.
 */
export const KEYS: readonly KeyDefinition[] = Object.freeze([
  { label: '±', name: 'Changer de signe', family: 'fn', action: pressToggleSign() },
  { label: '%', name: 'Pourcentage', family: 'fn', action: pressPercent(), shortcuts: ['%'] },
  {
    label: DISPLAY_OPERATOR_SYMBOLS[OPERATORS.DIVIDE],
    name: 'Diviser',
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
    name: 'Multiplier',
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
    name: 'Moins',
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
    name: 'Plus',
    family: 'op',
    action: pressOperator(OPERATORS.ADD),
    shortcuts: [OPERATORS.ADD],
    operator: OPERATORS.ADD
  },
  { label: '0', family: 'digit', action: pressDigit('0'), shortcuts: ['0'], isWide: true },
  {
    label: DECIMAL_COMMA,
    name: 'Virgule',
    family: 'digit',
    action: pressDecimalPoint(),
    shortcuts: [DECIMAL_POINT, DECIMAL_COMMA]
  },
  { label: '=', name: 'Égal', family: 'eq', action: pressEquals(), shortcuts: ['=', 'Enter'] }
]);
