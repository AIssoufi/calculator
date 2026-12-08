import { ENGINE_NUMBER_PATTERN, MAX_SAFE_INTEGER_BIGINT } from './constants';
import { absolute, EXACT_OPERATIONS, normalizeDecimal, powerOfTen } from './decimalOperations';
import type { Decimal, Operator } from './types';

/*
 * Exact decimal arithmetic, with `bigint`. The engine computes with JavaScript numbers, binary
 * floats that hold most decimals only approximately: `1234567.1 * 100000` gives
 * `123456710000.00002`. Read as the shortest decimal JavaScript writes for them, as they were
 * typed, the operands give an exact result here, which tells whether the float result is exact.
 */

/** Parameters of {@link computeExactResult}. */
interface ComputeExactResultParams {
  /** Left operand, as the engine computes with it. */
  left: number;
  /** Operator to apply; an unknown one gives no result. */
  operator: Operator;
  /** Right operand, as the engine computes with it. */
  right: number;
}

/** Parameters of {@link matchesDecimal}. */
interface MatchesDecimalParams {
  /** Number, as the engine computes with it. */
  value: number;
  /** Exact decimal to compare it with; `null` for a result that has none. */
  decimal: Decimal | null;
}

/**
 * Reads a number as the exact decimal of the shortest text JavaScript writes for it, which is the
 * number as it was typed: `0.1` is `1 × 10^-1`, not the binary float nearest to it.
 *
 * @param value - Number, as the engine computes with it.
 * @returns The exact decimal, zero for `-0`; `null` for a value that is not a finite number.
 * @example toDecimal(1234567.1) // { coefficient: 12345671n, exponent: -1 }
 * @example toDecimal(1e21) // { coefficient: 1n, exponent: 21 }
 */
export const toDecimal = (value: number): Decimal | null => {
  const groups = Number.isFinite(value)
    ? ENGINE_NUMBER_PATTERN.exec(String(value))?.groups
    : undefined;

  if (groups === undefined) {
    return null;
  }

  const { sign, integer, fraction = '', exponentSign = '', exponent = '0' } = groups;

  return normalizeDecimal({
    coefficient: BigInt(sign + integer + fraction),
    exponent: Number(exponentSign + exponent) - fraction.length
  });
};

/**
 * Computes the exact decimal result of an operation, each operand read as {@link toDecimal} reads
 * it.
 *
 * @returns The exact result; `null` for a quotient that never ends, as `1 / 3`, a division by
 * zero, an operand that is not a finite number, or an unknown operator.
 * @example
 * computeExactResult({ left: 9539234.09, operator: '*', right: 562942408 })
 * // { coefficient: 537003940910028872n, exponent: -2 }, that is 5370039409100288.72
 */
export const computeExactResult = ({
  left,
  operator,
  right
}: ComputeExactResultParams): Decimal | null => {
  const leftDecimal = toDecimal(left);
  const rightDecimal = toDecimal(right);
  const canCompute =
    leftDecimal !== null && rightDecimal !== null && Object.hasOwn(EXACT_OPERATIONS, operator);

  if (!canCompute) {
    return null;
  }

  return EXACT_OPERATIONS[operator]({ left: leftDecimal, right: rightDecimal });
};

/**
 * Gives the number of an exact decimal that is a safe integer, which a JavaScript number holds
 * exactly.
 *
 * @param decimal - Exact decimal, without trailing zeros in its coefficient.
 * @returns The integer; `null` for a decimal with a fraction or beyond `2^53 - 1`.
 * @example toSafeInteger({ coefficient: 12345671n, exponent: 4 }) // 123456710000
 */
export const toSafeInteger = (decimal: Decimal): number | null => {
  const hasFraction = decimal.exponent < 0;

  if (hasFraction) {
    return null;
  }

  const integer = decimal.coefficient * powerOfTen(decimal.exponent);
  const isSafe = absolute(integer) <= MAX_SAFE_INTEGER_BIGINT;

  return isSafe ? Number(integer) : null;
};

/**
 * Tells whether a number, read as {@link toDecimal} reads it, is a given exact decimal.
 *
 * @returns `false` as well for a value that is not a finite number, or a missing decimal.
 * @example matchesDecimal({ value: 0.3, decimal: { coefficient: 3n, exponent: -1 } }) // true
 */
export const matchesDecimal = ({ value, decimal }: MatchesDecimalParams): boolean => {
  const valueDecimal = toDecimal(value);

  if (valueDecimal === null || decimal === null) {
    return false;
  }

  return (
    valueDecimal.coefficient === decimal.coefficient && valueDecimal.exponent === decimal.exponent
  );
};
