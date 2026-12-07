import { ENGINE_NUMBER_PATTERN, INITIAL_STATE } from './constants';
import { evaluate } from './engine';
import type { CalculatorState } from './types';

/** Parameters of {@link reuseValue}. */
interface ReuseValueParams {
  /** Current state. Defaults to the initial state. */
  state?: CalculatorState;
  /** Number to reuse, as the engine writes it, such as `'-7.25'`; any other value is ignored. */
  value?: string;
}

/**
 * Puts a number of the history back on the screen, as « Réutiliser » does: the calculation starts
 * again from it, as from a result, so that an operator continues from it and a digit starts a new
 * entry. It lives next to the engine, never in it: `=` on a lone entry gives the same state.
 *
 * @returns The state holding the number, or the same state for a value that is not a finite
 * number.
 * @example reuseValue({ value: '150' }) // { ...INITIAL_STATE, entry: '150', result: 150, justEvaluated: true }
 */
export const reuseValue = ({
  state = INITIAL_STATE,
  value = ''
}: ReuseValueParams = {}): CalculatorState => {
  const isFiniteNumber =
    ENGINE_NUMBER_PATTERN.test(value) && Number.isFinite(Number.parseFloat(value));

  if (!isFiniteNumber) {
    return state;
  }

  return evaluate({ ...INITIAL_STATE, entry: value });
};
