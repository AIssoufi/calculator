import { INITIAL_STATE, OPERATORS } from './constants';
import { applyPercent } from './engine';
import { formatTerms } from './expression';
import { formatDisplayNumber, formatOperator } from './format';
import { computeOperation } from './operation';
import type { ComputedNumber, ExpressionTerm, Operator } from './types';
import { formatComputedNumber } from './utils';

/** A step of a calculation from left to right, written as the screen writes numbers. */
export interface OrderStep {
  /** The operation, on the running total, such as `'5 × 4'`. */
  operation: string;
  /** Its result, the next running total, such as `'20'`. */
  result: string;
}

/** A calculation whose result depends on the order of its operations. */
export interface OperationOrder {
  /** Result from left to right, as the screen shows it, such as `'20'`. */
  result: string;
  /** Result with the × and the ÷ first, as the screen would show it, such as `'14'`. */
  scientificResult: string;
  /** Operations from left to right, in the order the calculator does them. */
  steps: readonly OrderStep[];
}

/** A term that holds a number, with or without its `%`. */
type OperandTerm = Extract<ExpressionTerm, { type: 'number' | 'percent' }>;

/** A term that holds an operator. */
type OperatorTerm = Extract<ExpressionTerm, { type: 'operator' }>;

/** An operator with the number typed after it. */
interface Operation<Operand> {
  /** Operator, applied to what comes before it. */
  operator: Operator;
  /** Its right operand. */
  operand: Operand;
}

/** A calculation: its first number, then its operations in the order they were typed. */
interface Calculation<Operand> {
  /** Number the calculation starts from. */
  first: Operand;
  /** Operations that follow it. */
  operations: readonly Operation<Operand>[];
}

/** Parameters of {@link readOperand}. */
interface ReadOperandParams {
  /** Term of the number. */
  term: OperandTerm;
  /** Running total the number applies to; `null` for the first number. */
  total?: ComputedNumber | null;
  /** Operator before the number; `null` for the first number. */
  operator?: Operator | null;
}

/** A calculation computed from left to right, with the value the engine gave to each number. */
interface LeftToRightCalculation extends Calculation<ComputedNumber> {
  /** Result of the last operation. */
  total: ComputedNumber;
  /** Every operation, as the screen would write it. */
  steps: readonly OrderStep[];
}

/** Operators that a scientific calculator applies before `+` and `-`. */
const PRIORITY_OPERATORS: readonly Operator[] = Object.freeze([
  OPERATORS.MULTIPLY,
  OPERATORS.DIVIDE
]);

/** Tells whether a term holds a number. */
const isOperandTerm = (term: ExpressionTerm): term is OperandTerm =>
  term.type === 'number' || term.type === 'percent';

/** Tells whether a term holds an operator. */
const isOperatorTerm = (term: ExpressionTerm): term is OperatorTerm => term.type === 'operator';

/** Writes a number the engine computed as the screen shows it. */
const formatDisplayed = (number: ComputedNumber): string =>
  formatDisplayNumber(formatComputedNumber(number));

/**
 * Splits the terms of an expression into its first number and its operations.
 *
 * @returns The calculation, or `null` without an operation, or when an operator has no number
 * after it, as in `2 + =`.
 */
const readCalculation = (terms: readonly ExpressionTerm[]): Calculation<OperandTerm> | null => {
  const [first, ...operands] = terms.filter(isOperandTerm);
  const operators = terms.filter(isOperatorTerm);
  const hasOperation = operators.length > 0;
  const hasEveryOperand = operands.length === operators.length;

  if (!hasOperation || !hasEveryOperand) {
    return null;
  }

  return {
    first,
    operations: operators.map(({ operator }, index) => ({ operator, operand: operands[index] }))
  };
};

/**
 * Gives the value the engine computes with for a number of the expression: its full value, or for a
 * `%` the share that the engine itself gives, `10` for the `10 %` of `100 + 10 %`.
 */
const readOperand = ({
  term,
  total = null,
  operator = null
}: ReadOperandParams): ComputedNumber => {
  const { value, fullValue, isRounded = false } = term;
  const number = { value: Number.parseFloat(fullValue ?? value), isRounded };

  if (term.type === 'number') {
    return number;
  }

  const share = applyPercent({
    ...INITIAL_STATE,
    accumulator: total?.value ?? null,
    isAccumulatorRounded: total?.isRounded ?? false,
    pendingOperator: operator,
    entry: value,
    result: number.value,
    isResultRounded: number.isRounded
  });

  return { value: share.result ?? Number.NaN, isRounded: share.isResultRounded };
};

/** Computes a calculation in the order it was typed, as the engine does, and keeps each step. */
const computeLeftToRight = ({
  first,
  operations
}: Calculation<OperandTerm>): LeftToRightCalculation => {
  const firstNumber = readOperand({ term: first });
  const start: LeftToRightCalculation = {
    first: firstNumber,
    operations: [],
    total: firstNumber,
    steps: []
  };

  return operations.reduce((calculation, { operator, operand: term }) => {
    const operand = readOperand({ term, total: calculation.total, operator });
    const total = computeOperation({ left: calculation.total, operator, right: operand });
    const isFirstStep = calculation.steps.length === 0;
    // The first number keeps its own writing, such as `1,50`.
    const left = isFirstStep ? formatTerms([first]) : formatDisplayed(calculation.total);
    const operation = [left, formatOperator(operator), formatTerms([term])].join(' ');

    return {
      first: firstNumber,
      operations: [...calculation.operations, { operator, operand }],
      total,
      steps: [...calculation.steps, { operation, result: formatDisplayed(total) }]
    };
  }, start);
};

/**
 * Computes a calculation as a scientific calculator does, the × and the ÷ first, with the
 * arithmetic and the rounding of the engine.
 */
const computeWithPriority = ({
  first,
  operations
}: Calculation<ComputedNumber>): ComputedNumber => {
  // Each × and ÷ joins the number before it, which leaves only sums and differences.
  const { first: start, operations: sums } = operations.reduce<Calculation<ComputedNumber>>(
    (calculation, { operator, operand }) => {
      if (!PRIORITY_OPERATORS.includes(operator)) {
        return {
          first: calculation.first,
          operations: [...calculation.operations, { operator, operand }]
        };
      }

      const lastSum = calculation.operations.at(-1);

      if (lastSum === undefined) {
        const product = computeOperation({ left: calculation.first, operator, right: operand });
        return { first: product, operations: [] };
      }

      const product = computeOperation({ left: lastSum.operand, operator, right: operand });
      return {
        first: calculation.first,
        operations: [
          ...calculation.operations.slice(0, -1),
          { operator: lastSum.operator, operand: product }
        ]
      };
    },
    { first, operations: [] }
  );

  return sums.reduce(
    (left, { operator, operand }) => computeOperation({ left, operator, right: operand }),
    start
  );
};

/**
 * Explains a calculation that a scientific calculator would answer differently: the calculator
 * goes from left to right, so `2 + 3 × 4 =` gives `20`, where the priority of the operations gives
 * `14`. It compares what the screen would show, not the values, and gives a `%` the share the
 * engine gave it. It is pure and lives next to the engine, whose results it never changes.
 *
 * @param terms - Terms of a complete expression; its `=` is ignored.
 * @returns The two results and the steps, or `null` when both orders show the same result, when a
 * number is missing, as in `2 + =`, or when a result is not finite, as in `1 ÷ 0 =`.
 * @example explainOperationOrder(termsOf2Plus3Times4)
 * // { result: '20', scientificResult: '14',
 * //   steps: [{ operation: '2 + 3', result: '5' }, { operation: '5 × 4', result: '20' }] }
 */
export const explainOperationOrder = (
  terms: readonly ExpressionTerm[] = []
): OperationOrder | null => {
  const calculation = readCalculation(terms);

  if (calculation === null) {
    return null;
  }

  const leftToRight = computeLeftToRight(calculation);
  const scientificTotal = computeWithPriority(leftToRight);
  const areBothFinite =
    Number.isFinite(leftToRight.total.value) && Number.isFinite(scientificTotal.value);

  if (!areBothFinite) {
    return null;
  }

  const result = formatDisplayed(leftToRight.total);
  const scientificResult = formatDisplayed(scientificTotal);
  const showsSameResult = result === scientificResult;

  return showsSameResult ? null : { result, scientificResult, steps: leftToRight.steps };
};
