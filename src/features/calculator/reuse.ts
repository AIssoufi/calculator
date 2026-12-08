import { INITIAL_STATE } from './constants';
import { evaluate } from './engine';
import { readFullValue } from './fullValue';
import type { CalculatorState, ReusedResult } from './types';
import { isFiniteEngineNumber } from './utils';

/** Parameters of {@link reuseValue}. */
interface ReuseValueParams extends Partial<ReusedResult> {
  /** Current state. Defaults to the initial state. */
  state?: CalculatorState;
}

/**
 * Gives the state of a result to put back, before `=` makes it the result: its text as the entry,
 * and the value the engine computes with, the full one when the text rounds it, with its rounded
 * mark. A result kept without its mark, before #182, is a typed entry, which the engine reads from
 * its writing.
 */
const toReusedEntryState = ({ value, fullValue, isRounded }: ReusedResult): CalculatorState => {
  if (isRounded === undefined) {
    return { ...INITIAL_STATE, entry: value };
  }

  const computedValue = readFullValue({ value, fullValue }) ?? value;

  return {
    ...INITIAL_STATE,
    entry: value,
    result: Number.parseFloat(computedValue),
    isResultRounded: isRounded
  };
};

/**
 * Puts a result of the history back on the screen, as « Réutiliser » does: the calculation starts
 * again from it, as from a result, so that an operator continues from it and a digit starts a new
 * entry. The engine computes with its full value and its rounded mark, so that the next result
 * follows the same rules as keys typed in a row: `1 ÷ 3 =`, « Réutiliser » then `× 3 =` gives `1`
 * (#182). It lives next to the engine, never in it: `=` on a lone entry gives the same state.
 *
 * @returns The state holding the number, or the same state for a value that is not a finite
 * number. A full value that the screen would not show as the value is left out.
 * @example
 * reuseValue({ value: '150', isRounded: false }); // INITIAL_STATE with entry '150', result 150
 * @example
 * reuseValue({ value: '0.333333333333', fullValue: '0.3333333333333333', isRounded: true });
 * // result 0.3333333333333333, isResultRounded
 */
export const reuseValue = ({
  state = INITIAL_STATE,
  value = '',
  fullValue,
  isRounded
}: ReuseValueParams = {}): CalculatorState => {
  if (!isFiniteEngineNumber(value)) {
    return state;
  }

  return evaluate(toReusedEntryState({ value, fullValue, isRounded }));
};
