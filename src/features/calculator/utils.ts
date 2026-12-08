import {
  ADDITIVE_PRECISION_DIGITS,
  ANY_DIGIT_PATTERN,
  DISPLAY_PRECISION_DIGITS,
  ENGINE_NUMBER_PATTERN,
  EXPONENT_FRACTION_DIGITS,
  MANTISSA_TRAILING_ZEROS_PATTERN,
  OPERATORS,
  OPERATOR_SYMBOLS,
  ROUNDED_INTEGER_THRESHOLD,
  SINGLE_DIGIT_PATTERN,
  ZERO_ENTRY
} from './constants';
import type { Digit, Operator } from './types';

/** The two operands of an arithmetic operation. */
interface Operands {
  /** Left operand: the running total. */
  left: number;
  /** Right operand: the value of the entry. */
  right: number;
}

/** Parameters of {@link applyOperator}. */
interface ApplyOperatorParams extends Operands {
  /** Operator to apply; an unknown one returns the right operand unchanged. */
  operator: Operator;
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

/**
 * Tells whether a key is a single digit from `0` to `9`.
 *
 * @param key - Key pressed, any value.
 * @returns `false` for anything else, such as `'12'`, `'.'`, `5` or `undefined`.
 */
export const isDigit = (key: unknown): key is Digit =>
  typeof key === 'string' && SINGLE_DIGIT_PATTERN.test(key);

/**
 * Tells whether a key is one of the four {@link OPERATORS}.
 *
 * @param key - Key pressed, any value.
 * @returns `false` for anything else, such as `'x'` or `undefined`.
 */
export const isOperator = (key: unknown): key is Operator => OPERATOR_SYMBOLS.includes(key);

/**
 * Tells whether a value is a finite number as the engine writes it, such as `'-0.5'`, `'0.'` or
 * `'1.5e+16'`.
 *
 * @param value - Any value.
 * @returns `false` for anything else, such as `'1,5'`, `'1e+400'`, `''`, `1.5` or `undefined`.
 */
export const isFiniteEngineNumber = (value: unknown): value is string =>
  typeof value === 'string' &&
  ENGINE_NUMBER_PATTERN.test(value) &&
  Number.isFinite(Number.parseFloat(value));

/**
 * Counts the digits of an entry, leaving out its sign and its decimal point.
 *
 * @param entry - Entry of the engine, such as `'-1.05'`.
 * @returns The number of digits, `0` for an empty entry.
 */
export const countDigits = (entry: string): number => (entry.match(ANY_DIGIT_PATTERN) ?? []).length;

/**
 * Reads an entry as a number, including an unfinished one such as `'0.'` or `'-0'`.
 *
 * @param entry - Entry of the engine.
 * @returns Its value, or `0` when it holds no number, such as `''`.
 * @example parseEntry('-1.') // -1
 */
export const parseEntry = (entry: string): number => {
  const value = Number.parseFloat(entry);
  return Number.isFinite(value) ? value : 0;
};

/**
 * Formats a number for the screen, rounded to {@link DISPLAY_PRECISION_DIGITS} significant digits
 * so float noise does not show. A safe integer is exact, so it is shown in full; a value that
 * rounding leaves without a fraction, or with wrong trailing digits, because its integer part holds
 * all the significant digits, is shown in exponent notation, so a rounded result never looks exact.
 *
 * @param value - Number to show.
 * @returns A safe integer in full; from {@link ROUNDED_INTEGER_THRESHOLD}, the exponent notation
 * without trailing zeros; any other value rounded to {@link DISPLAY_PRECISION_DIGITS} significant
 * digits; or `'0'` for a value that is not a finite number: the engine reports those as an error
 * before it formats anything.
 * @example formatNumber(0.1 + 0.2) // '0.3'
 * @example formatNumber(123456789 * 123456789) // '1.52415787502e+16'
 */
export const formatNumber = (value: number): string => {
  if (!Number.isFinite(value)) {
    return ZERO_ENTRY;
  }

  if (Number.isSafeInteger(value)) {
    return String(value);
  }

  const rounded = Number(value.toPrecision(DISPLAY_PRECISION_DIGITS));
  const integerPartFillsPrecision = Math.abs(rounded) >= ROUNDED_INTEGER_THRESHOLD;

  if (integerPartFillsPrecision) {
    return value
      .toExponential(EXPONENT_FRACTION_DIGITS)
      .replace(MANTISSA_TRAILING_ZEROS_PATTERN, '');
  }

  return String(rounded);
};

/**
 * Applies an operator to two operands.
 *
 * @returns The result, which is `Infinity` or `NaN` for a division by zero: the caller checks it.
 * @example applyOperator({ left: 2, operator: '*', right: 3 }) // 6
 */
export const applyOperator = ({ left, operator, right }: ApplyOperatorParams): number => {
  if (!isOperator(operator)) {
    return right;
  }

  return OPERATIONS[operator]({ left, right });
};
