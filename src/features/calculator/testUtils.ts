import calculatorReducer, {
  type CalculatorSliceState,
  pressDecimalPoint,
  pressDigit,
  pressEquals,
  pressOperator,
  pressPercent,
  pressToggleSign
} from './calculatorSlice';
import type { Digit, Operator } from './types';

/** The action of a key of the calculator. */
type KeyAction = Parameters<typeof calculatorReducer>[1];

/** Gives the action of a key, one character. */
const toAction = (key: string): KeyAction => {
  switch (key) {
    case '=':
      return pressEquals();
    case '%':
      return pressPercent();
    case '~':
      return pressToggleSign();
    case '.':
      return pressDecimalPoint();
    case '+':
    case '-':
    case '*':
    case '/':
      return pressOperator(key satisfies Operator);
    default:
      return pressDigit(key as Digit);
  }
};

/**
 * Gives the actions of the keys of a calculation, to dispatch to a store.
 *
 * @param keys - The keys, one character each: the digits, `.`, `+`, `-`, `*`, `/`, `%`, `=`, and `~`
 * for `±`.
 * @returns The actions, in the order of the keys.
 * @example toKeyActions('2+3*4=').forEach(store.dispatch)
 */
export const toKeyActions = (keys: string): KeyAction[] => [...keys].map(toAction);

/**
 * Gives the state of the calculator once the keys of a calculation are pressed.
 *
 * @param keys - The keys, written as for {@link toKeyActions}.
 * @returns The state of the slice, from the start.
 */
export const pressKeys = (keys: string): CalculatorSliceState =>
  toKeyActions(keys).reduce(calculatorReducer, calculatorReducer(undefined, { type: 'init' }));
