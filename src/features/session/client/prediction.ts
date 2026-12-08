import calculatorReducer, { type CalculatorSliceState } from '../../calculator/calculatorSlice';
import { canClearEntry } from '../../calculator/engine';
import { getKeyAction } from '../../calculator/keyIds';
import type { KeyId } from '../../calculator/types';

/** Parameters of {@link applyKey}. */
export interface ApplyKeyParams {
  /** The state of the calculator. */
  state: CalculatorSliceState;
  /** The key pressed. */
  key: KeyId;
}

/** Parameters of {@link predictState}. */
export interface PredictStateParams {
  /** The last state that the session sent. */
  confirmed: CalculatorSliceState;
  /** Keys this browser sent that the session did not answer yet, in the order they were pressed. */
  pendingKeys: readonly KeyId[];
}

/**
 * Applies a key to a state of the calculator, as the session does: the clear key clears the entry
 * while there is one, and everything otherwise.
 *
 * @returns The next state, the same object for a key that changes nothing.
 * @example
 * applyKey({ state, key: 'digit-7' }); // the state with 7 typed
 */
export const applyKey = ({ state, key }: ApplyKeyParams): CalculatorSliceState =>
  calculatorReducer(
    state,
    getKeyAction({ keyId: key, canClearEntry: canClearEntry(state.engine) })
  );

/**
 * Gives the state this browser shows in a session (decision 0016): the last state the session
 * sent, with the keys this browser pressed since applied again, which the session will answer in
 * the same order. A key pressed here thus shows at once, and the keys of the others never undo it
 * while it travels.
 *
 * @returns The state to show, the confirmed one when no key waits.
 */
export const predictState = ({
  confirmed,
  pendingKeys
}: PredictStateParams): CalculatorSliceState =>
  pendingKeys.reduce((state, key) => applyKey({ state, key }), confirmed);

/** Parameters of {@link isSameState}. */
export interface IsSameStateParams {
  /** A state of the calculator. */
  first: CalculatorSliceState;
  /** Another one. */
  second: CalculatorSliceState;
}

/**
 * Tells whether two states of the calculator show the same thing, whether they are the same
 * object or one received from the session, so that a state already shown is not put in place
 * again.
 *
 * @returns `true` for equal engines and expressions.
 */
export const isSameState = ({ first, second }: IsSameStateParams): boolean =>
  first === second || JSON.stringify(first) === JSON.stringify(second);
