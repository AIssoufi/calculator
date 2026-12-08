import { toExpressionNumber } from '../../calculator/fullValue';
import type { CalculatorState, Expression } from '../../calculator/types';
import type { HistoryTerm, RecordedCalculation } from '../types';

/** Parameters of {@link getRecordedCalculation}. */
interface GetRecordedCalculationParams {
  /** State of the engine before `=`. */
  before: CalculatorState;
  /** State of the engine after `=`. */
  after: CalculatorState;
  /** Expression after `=`, which ends with it once a calculation is complete. */
  expression: Expression;
}

/** Tells whether a term of an expression is kept in the history: any but the final `=`. */
const isHistoryTerm = (term: Expression['terms'][number]): term is HistoryTerm =>
  term.type !== 'equals';

/**
 * Gives the calculation that a press of `=` adds to the history: one for each `=` that applies an
 * operator, a repeated `=` included, and none for `5 =`, `2 + =`, an ignored `=` or an error (M5
 * in `REPONSES.md`).
 *
 * @returns The terms of the calculation without its `=`, and its result as the engine writes it,
 * with its full value when the text rounds it and whether it is rounded (#182); `null` when the
 * press records nothing.
 * @example getRecordedCalculation({ before, after, expression }) // after 48 × 3 + 12 =: { expression: [48, ×, 3, +, 12], result: '156' }
 */
export const getRecordedCalculation = ({
  before,
  after,
  expression
}: GetRecordedCalculationParams): RecordedCalculation | null => {
  const isIgnored = after === before;
  // The engine keeps the operation it applied, for a repeated `=`, only when it gave a result.
  const appliedOperator = after.justEvaluated && after.lastOperation !== null;
  const terms = expression.terms.filter(isHistoryTerm);
  const endsWithEquals = expression.terms.at(-1)?.type === 'equals';
  const isCompleteCalculation = endsWithEquals && terms.length > 0;
  const recordsCalculation =
    !isIgnored && !after.hasError && appliedOperator && isCompleteCalculation;

  if (!recordsCalculation) {
    return null;
  }

  const { fullValue } = toExpressionNumber({ text: after.entry, value: after.result });
  const calculation = {
    expression: terms,
    result: after.entry,
    isResultRounded: after.isResultRounded
  };

  return fullValue === undefined ? calculation : { ...calculation, resultFullValue: fullValue };
};
