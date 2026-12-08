import { ADDITIVE_PRECISION_DIGITS, OPERATORS, ROUNDED_INTEGER_THRESHOLD } from './constants';
import { computeExactResult, matchesDecimal, toExactFraction, toSafeInteger } from './decimal';
import type { ComputedNumber, Operator } from './types';
import { isOperator } from './utils';

/** The two operands of an arithmetic operation. */
interface Operands {
  /** Left operand: the running total. */
  left: number;
  /** Right operand: the value of the entry. */
  right: number;
}

/** Parameters of {@link computeOperation}. */
interface ComputeOperationParams {
  /** Left operand: the running total, or the result a repeated `=` starts from. */
  left: ComputedNumber;
  /** Operator to apply; an unknown one returns the right operand unchanged. */
  operator: Operator;
  /** Right operand: the value of the entry. */
  right: ComputedNumber;
}

/** Parameters of {@link roundToOperandPrecision}. */
interface RoundToOperandPrecisionParams extends Operands {
  /** Sum or difference of the two operands, as JavaScript computes it. */
  result: number;
}

/**
 * Rounds a sum or a difference to {@link ADDITIVE_PRECISION_DIGITS} significant digits of its
 * larger operand, which drops the float noise that rounding the result alone keeps when close
 * values cancel out: `0.1 + 0.2 - 0.3` gives `5.55e-17` in JavaScript, and `0` once rounded. From
 * `10^15`, where the rounding would drop integer digits, and for operands that are both zero or not
 * finite, the result is kept as it is; so is a result from {@link ROUNDED_INTEGER_THRESHOLD} whose
 * rounding would drop the whole fraction, such as `100000000000.00001`, which the screen would
 * then show as an exact integer.
 *
 * @returns The rounded result, `0` rather than `-0`, or the result unchanged.
 * @example roundToOperandPrecision({ left: 0.1 + 0.2, right: 0.3, result: 0.1 + 0.2 - 0.3 }) // 0
 */
export const roundToOperandPrecision = ({
  left,
  right,
  result
}: RoundToOperandPrecisionParams): number => {
  const largerMagnitude = Math.max(Math.abs(left), Math.abs(right));
  const largerExponent = Math.floor(Math.log10(largerMagnitude));
  const scale = 10 ** (ADDITIVE_PRECISION_DIGITS - 1 - largerExponent);
  // A scale below 1 would round integer digits; an infinite or NaN one comes from zero, tiny or
  // non-finite operands.
  const keepsIntegerDigits = Number.isFinite(scale) && scale >= 1;

  if (!keepsIntegerDigits) {
    return result;
  }

  const rounded = Math.round(result * scale) / scale;
  // The screen shows an integer in full, as exact: from ROUNDED_INTEGER_THRESHOLD, the fraction
  // dropped here would no longer show in exponent notation that the result is rounded.
  const hidesFraction =
    Number.isInteger(rounded) &&
    !Number.isInteger(result) &&
    Math.abs(rounded) >= ROUNDED_INTEGER_THRESHOLD;

  if (hidesFraction) {
    return result;
  }

  // Math.round gives -0 for a small negative noise, such as -2.78e-17.
  const isZero = rounded === 0;
  return isZero ? 0 : rounded;
};

/** Computation of each operator, keyed by its symbol. */
const OPERATIONS: Record<Operator, (operands: Operands) => number> = {
  [OPERATORS.ADD]: ({ left, right }) =>
    roundToOperandPrecision({ left, right, result: left + right }),
  [OPERATORS.SUBTRACT]: ({ left, right }) =>
    roundToOperandPrecision({ left, right, result: left - right }),
  [OPERATORS.MULTIPLY]: ({ left, right }) => left * right,
  [OPERATORS.DIVIDE]: ({ left, right }) => left / right
};

/** Tells whether a number the engine computed is a zero it knows to be exact. */
const isExactZero = ({ value, isRounded }: ComputedNumber): boolean => value === 0 && !isRounded;

/**
 * Tells whether an exact zero gives the result of an operation whatever its other operand, which
 * may then be rounded: a product by zero, or zero divided by another number, is zero.
 */
const isAbsorbedByZero = ({ left, operator, right }: ComputeOperationParams): boolean => {
  const isProductByZero =
    operator === OPERATORS.MULTIPLY && (isExactZero(left) || isExactZero(right));
  const isZeroDividend = operator === OPERATORS.DIVIDE && isExactZero(left) && right.value !== 0;

  return isProductByZero || isZeroDividend;
};

/**
 * Applies an operator to two numbers the engine computed, and tells whether the result is rounded.
 * A result whose exact decimal value, the operands read as they were typed, is a safe integer is
 * that integer, without the float noise: `1234567.1 × 100000` gives `123456710000`, not
 * `123456710000.00002`. So is an exact value with a fraction that fits in 15 significant digits,
 * unless an operand is rounded: `0.1 × 3` gives `0.3`, not `0.30000000000000004`. Any other result
 * is the one JavaScript computes, rounded when it is not that exact value, as
 * `9539234.09 × 562942408`, whose float `5370039409100289` lost the fraction of
 * `5370039409100288.72`, or `1 ÷ 3`. A result computed from a rounded operand is rounded too,
 * unless an exact zero gives it whatever that operand: `× 0` gives an exact `0`.
 *
 * @returns The result, whose value is `Infinity` or `NaN` for a division by zero: the caller
 * checks it.
 * @example
 * computeOperation({
 *   left: { value: 1234567.1, isRounded: false },
 *   operator: '*',
 *   right: { value: 100000, isRounded: false }
 * }) // { value: 123456710000, isRounded: false }
 */
export const computeOperation = ({
  left,
  operator,
  right
}: ComputeOperationParams): ComputedNumber => {
  if (!isOperator(operator)) {
    return right;
  }

  const exactResult = computeExactResult({ left: left.value, operator, right: right.value });
  const exactInteger = exactResult === null ? null : toSafeInteger(exactResult);
  const hasRoundedOperand = left.isRounded || right.isRounded;

  if (exactInteger !== null) {
    const isRounded = hasRoundedOperand && !isAbsorbedByZero({ left, operator, right });
    return { value: exactInteger, isRounded };
  }

  // The decimal of a rounded operand keeps its float noise, which the float computation below
  // drops from a sum or a difference.
  const canKeepExactFraction = exactResult !== null && !hasRoundedOperand;
  const exactFraction = canKeepExactFraction ? toExactFraction(exactResult) : null;

  if (exactFraction !== null) {
    return { value: exactFraction, isRounded: false };
  }

  const value = OPERATIONS[operator]({ left: left.value, right: right.value });
  const isExactValue = matchesDecimal({ value, decimal: exactResult });

  return { value, isRounded: hasRoundedOperand || !isExactValue };
};
