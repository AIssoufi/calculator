import { EMPTY_EXPRESSION, INITIAL_STATE } from './constants';
import { applyPercent, chooseOperator, evaluate } from './engine';
import { followKey } from './expression';
import type {
  CalculatorState,
  Expression,
  ExpressionKey,
  ExpressionNumber,
  ExpressionTerm
} from './types';
import { isFiniteEngineNumber } from './utils';

/** A term of a calculation to replay: a number, a number `%` was applied to, or an operator. */
export type ReplayedTerm = Exclude<ExpressionTerm, { type: 'equals' }>;

/** A calculation the engine replayed, as the screen shows it once `=` is pressed. */
export interface ReplayedCalculation {
  /** State of the engine after `=`, which the next key continues from. */
  engine: CalculatorState;
  /** Expression above the result, ending with `=`. */
  expression: Expression;
  /**
   * State of the engine once the terms are typed, before `=`, which tells with the state after it
   * whether the history records the calculation.
   */
  typed: CalculatorState;
  /** Result, as the engine writes it, such as `'150'`. */
  result: string;
}

/** A step of the replay: the state of the engine and the expression that follows it. */
interface ReplayStep {
  /** State of the engine. */
  engine: CalculatorState;
  /** Expression above the result. */
  expression: Expression;
}

/** Parameters of {@link pressReplayedKey}. */
interface PressReplayedKeyParams {
  /** Step the key is pressed on. */
  step: ReplayStep;
  /** Key pressed, as the expression follows it. */
  key: ExpressionKey;
  /** What the engine does with the key. */
  apply: (engine: CalculatorState) => CalculatorState;
}

/** Parameters of {@link typeNumber}. */
interface TypeNumberParams {
  /** Step the number is typed on, with an empty entry. */
  step: ReplayStep;
  /** Number, as the engine writes it, with the full value of a rounded result. */
  number: ExpressionNumber;
}

/** Hands a key to the engine and lets the expression follow it, as the calculator slice does. */
const pressReplayedKey = ({ step, key, apply }: PressReplayedKeyParams): ReplayStep => {
  const after = apply(step.engine);

  return {
    engine: after,
    expression: followKey({ expression: step.expression, key, before: step.engine, after })
  };
};

/**
 * Types a number as an entry, digits and point at once: the replay starts from an empty entry,
 * at the start or after an operator, so the number is the whole entry. It may hold more digits
 * than a typed entry, since the expression keeps results too, such as `1250000000`. The engine
 * computes with its full value, if any, while the screen shows it rounded, and as a rounded one
 * when it carries the mark, whatever its writing: `100000000` taken from `1 ÷ 3 × 300000000`
 * stays rounded, and `1234567890123456` taken from an exact result stays exact (#182).
 */
const typeNumber = ({ step, number }: TypeNumberParams): ReplayStep => {
  const { value, fullValue, isRounded = false } = number;

  return pressReplayedKey({
    step,
    key: { type: 'digit' },
    apply: engine => ({
      ...engine,
      entry: value,
      result: Number.parseFloat(fullValue ?? value),
      isResultRounded: isRounded
    })
  });
};

/** Replays one term: types its number, then `%` for a percent, or presses its operator. */
const replayTerm = (step: ReplayStep, term: ReplayedTerm): ReplayStep => {
  if (term.type === 'operator') {
    const { operator } = term;

    return pressReplayedKey({
      step,
      key: { type: 'operator', operator },
      apply: engine => chooseOperator({ state: engine, operator })
    });
  }

  const typed = typeNumber({ step, number: term });

  return term.type === 'percent'
    ? pressReplayedKey({ step: typed, key: { type: 'percent' }, apply: applyPercent })
    : typed;
};

/**
 * Tells whether a term can be replayed: an operator, or a finite number as the engine writes it,
 * whose full value, if any, is one too, since the engine would read any other entry as `0`.
 */
const isReplayableTerm = (term: ReplayedTerm): boolean => {
  if (term.type === 'operator') {
    return true;
  }

  const hasReplayableFullValue =
    term.fullValue === undefined || isFiniteEngineNumber(term.fullValue);

  return isFiniteEngineNumber(term.value) && hasReplayableFullValue;
};

/**
 * Replays a calculation with the engine, from an empty calculator, as if its keys were typed then
 * `=` pressed: the engine computes the result again, whatever result came with the calculation.
 * Each number is typed as the expression writes it, and a number taken from a rounded result
 * computes with its full value and its rounded mark, as it did on the screen it comes from (Q59,
 * #182); without its full value, as in a row of the history kept before #149, such a calculation
 * can give another last digit. It lives next to the engine, never in it.
 *
 * @param terms - Terms of the calculation, without its `=`, alternating numbers and operators;
 * the caller checks their order.
 * @returns The state of the engine and the expression after `=`, the state before it, and the
 * result, `''` when the engine ends in an error, such as a division by zero; `null` when a number
 * is not a finite number of the engine.
 * @example replayCalculation(termsOf1250Times12Percent) // { result: '150', … }
 */
export const replayCalculation = (
  terms: readonly ReplayedTerm[] = []
): ReplayedCalculation | null => {
  if (!terms.every(isReplayableTerm)) {
    return null;
  }

  const start: ReplayStep = { engine: INITIAL_STATE, expression: EMPTY_EXPRESSION };
  const typed = terms.reduce(replayTerm, start);
  const done = pressReplayedKey({ step: typed, key: { type: 'equals' }, apply: evaluate });

  return { ...done, typed: typed.engine, result: done.engine.entry };
};
