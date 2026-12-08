import type { PayloadAction, UnknownAction } from '@reduxjs/toolkit';

import { createPlainSlice } from '../../utils/createPlainSlice';
import { EMPTY_ENTRY, EMPTY_EXPRESSION, INITIAL_STATE } from './constants';
import {
  applyPercent,
  canClearEntry,
  chooseOperator,
  clearAll,
  clearEntry,
  evaluate,
  getDisplayValue,
  inputDecimalPoint,
  inputDigit,
  toggleSign
} from './engine';
import { followKey } from './expression';
import { reuseValue } from './reuse';
import type { CalculatorState, Expression, ExpressionKey, Operator, ReusedResult } from './types';

/** State of the calculator slice: the engine, and the expression that follows its key presses. */
export interface CalculatorSliceState {
  /** State of the engine, which computes the result. */
  engine: CalculatorState;
  /** Expression above the result, which keeps what was typed since the calculation began. */
  expression: Expression;
}

/** Part of the root state that the selectors of this slice read. */
interface CalculatorRootState {
  /** State of this slice, under the key the store gives it. */
  calculator: CalculatorSliceState;
}

/** Parameters of {@link pressKey}. */
interface PressKeyParams {
  /** State of the slice before the key press, which is left as it is. */
  state: Readonly<CalculatorSliceState>;
  /** Key pressed, as the expression follows it. */
  key: ExpressionKey;
  /** What the engine does with the key: it gives the next state of the engine. */
  apply: (engine: CalculatorState) => CalculatorState;
}

/** Puts a whole state of the slice in place; a payload without an engine or an expression is none. */
const replaceState = (
  state: Readonly<CalculatorSliceState>,
  action: PayloadAction<CalculatorSliceState>
): CalculatorSliceState => {
  const { engine, expression }: Partial<CalculatorSliceState> = action.payload ?? {};

  if (!engine || !expression) {
    return state;
  }

  return { engine, expression };
};

/** State of the slice before any key press. */
const INITIAL_SLICE_STATE: CalculatorSliceState = {
  engine: INITIAL_STATE,
  expression: EMPTY_EXPRESSION
};

/**
 * Hands a key press to the engine, then lets the expression follow it. A key that changes neither
 * the engine nor the expression gives back the same state, so that no component re-renders.
 */
const pressKey = ({ state, key, apply }: PressKeyParams): CalculatorSliceState => {
  const before = state.engine;
  const after = apply(before);
  const expression = followKey({ expression: state.expression, key, before, after });
  const isUnchanged = after === before && expression === state.expression;

  return isUnchanged ? state : { engine: after, expression };
};

/**
 * Redux slice of the calculator: a thin wrapper that hands each key press to the engine, which
 * holds all the logic, and to the expression, which follows the engine.
 */
export const calculatorSlice = createPlainSlice({
  name: 'calculator',
  initialState: INITIAL_SLICE_STATE,
  reducers: {
    pressDigit: (state, action: PayloadAction<string>) =>
      pressKey({
        state,
        key: { type: 'digit' },
        apply: engine => inputDigit({ state: engine, digit: action.payload })
      }),
    pressDecimalPoint: state =>
      pressKey({ state, key: { type: 'digit' }, apply: inputDecimalPoint }),
    pressOperator: (state, action: PayloadAction<Operator>) =>
      pressKey({
        state,
        key: { type: 'operator', operator: action.payload },
        apply: engine => chooseOperator({ state: engine, operator: action.payload })
      }),
    pressEquals: state => pressKey({ state, key: { type: 'equals' }, apply: evaluate }),
    pressToggleSign: state => pressKey({ state, key: { type: 'toggleSign' }, apply: toggleSign }),
    pressPercent: state => pressKey({ state, key: { type: 'percent' }, apply: applyPercent }),
    pressClearEntry: state => pressKey({ state, key: { type: 'clearEntry' }, apply: clearEntry }),
    pressAllClear: state => pressKey({ state, key: { type: 'clearAll' }, apply: clearAll }),
    /**
     * Puts a result of the history back on the screen, as « Réutiliser » does: the calculation
     * starts again from it, with its full value and its rounded mark, and the expression empties
     * (M4). A value that is not a number changes nothing.
     */
    reuseResult: (state, action: PayloadAction<ReusedResult>) => {
      const engine = reuseValue({ ...action.payload, state: state.engine });

      if (engine === state.engine) {
        return state;
      }

      return { engine, expression: EMPTY_EXPRESSION };
    },
    /**
     * Shows a calculation the engine replayed, such as the one a shared link carries: the screen
     * shows its expression and its result as after `=`, and the next key continues from them. A
     * payload without an engine or an expression changes nothing.
     */
    showCalculation: replaceState,
    /**
     * Shows the state of the calculator that a shared session sent (decision 0016), as it is: no
     * effect plays and no calculation goes to the history, since the session says who pressed
     * which key. A payload without an engine or an expression changes nothing.
     */
    applySessionState: replaceState
  }
});

export const {
  applySessionState,
  pressAllClear,
  pressClearEntry,
  pressDecimalPoint,
  pressDigit,
  pressEquals,
  pressOperator,
  pressPercent,
  pressToggleSign,
  reuseResult,
  showCalculation
} = calculatorSlice.actions;

/**
 * Selects the text of the screen.
 *
 * @param state - Root state of the store.
 * @returns The error message, the entry or the running total.
 */
export const selectDisplayValue = (state: CalculatorRootState): string =>
  getDisplayValue(state.calculator.engine);

/**
 * Selects the expression above the result.
 *
 * @param state - Root state of the store.
 * @returns The terms typed since the calculation began, the entry left out.
 */
export const selectExpression = (state: CalculatorRootState): Expression =>
  state.calculator.expression;

/**
 * Selects whether the clear key clears the entry (`C`) rather than everything (`AC`).
 *
 * @param state - Root state of the store.
 * @returns Whether there is an entry or an error to clear.
 */
export const selectCanClearEntry = (state: CalculatorRootState): boolean =>
  canClearEntry(state.calculator.engine);

/**
 * Selects whether the screen shows an error, after an operation without a finite result.
 *
 * @param state - Root state of the store.
 * @returns Whether only a digit, a decimal point, `C` or `AC` can go on.
 */
export const selectHasError = (state: CalculatorRootState): boolean =>
  state.calculator.engine.hasError;

/**
 * Selects the operator that waits for its right operand, which its key shows armed until the
 * operand is typed.
 *
 * @param state - Root state of the store.
 * @returns The pending operator while no operand follows it and no error shows, `null` otherwise.
 */
export const selectArmedOperator = (state: CalculatorRootState): Operator | null => {
  const { pendingOperator, entry, hasError } = state.calculator.engine;
  const isWaitingForOperand = !hasError && entry === EMPTY_ENTRY;

  return isWaitingForOperand ? pendingOperator : null;
};

/**
 * Tells whether an action belongs to this slice: a key pressed, a result reused or a calculation
 * shown, which changes the screen.
 *
 * @param action - Action dispatched to the store.
 * @returns Whether the action is one of the calculator.
 */
export const isCalculatorAction = (action: UnknownAction): boolean =>
  action.type.startsWith(`${calculatorSlice.name}/`);

/** Reducer of the calculator slice, which the store holds under the `calculator` key. */
export default calculatorSlice.reducer;
