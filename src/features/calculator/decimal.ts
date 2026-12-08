import {
  DECIMAL_BASE,
  DECIMAL_BASE_PRIME_FACTORS,
  ENGINE_NUMBER_PATTERN,
  MAX_SAFE_INTEGER_BIGINT,
  OPERATORS,
  ZERO_DECIMAL
} from './constants';
import type { Decimal, Operator } from './types';

/*
 * Exact decimal arithmetic, with `bigint`. The engine computes with JavaScript numbers, binary
 * floats that hold most decimals only approximately: `1234567.1 * 100000` gives
 * `123456710000.00002`. Read as the shortest decimal JavaScript writes for them, as they were
 * typed, the operands give an exact result here, which tells whether the float result is exact.
 */

/** The two exact operands of an operation. */
interface DecimalOperands {
  /** Left operand. */
  left: Decimal;
  /** Right operand. */
  right: Decimal;
}

/** Parameters of {@link computeExactResult}. */
interface ComputeExactResultParams {
  /** Left operand, as the engine computes with it. */
  left: number;
  /** Operator to apply; an unknown one gives no result. */
  operator: Operator;
  /** Right operand, as the engine computes with it. */
  right: number;
}

/** Parameters of {@link alignCoefficient}. */
interface AlignCoefficientParams {
  /** Decimal to write again. */
  decimal: Decimal;
  /** Exponent to write it with, at most its own. */
  exponent: number;
}

/** Parameters of {@link greatestCommonDivisor}. */
interface GreatestCommonDivisorParams {
  /** First integer. */
  left: bigint;
  /** Second integer. */
  right: bigint;
}

/** Parameters of {@link matchesDecimal}. */
interface MatchesDecimalParams {
  /** Number, as the engine computes with it. */
  value: number;
  /** Exact decimal to compare it with; `null` for a result that has none. */
  decimal: Decimal | null;
}

/** Gives `10^exponent` as a `bigint`, for an exponent of `0` or more. */
const powerOfTen = (exponent: number): bigint => DECIMAL_BASE ** BigInt(exponent);

/** Gives the absolute value of a `bigint`. */
const absolute = (value: bigint): bigint => (value < 0n ? -value : value);

/** Drops the trailing zeros of a coefficient, so that each number has a single writing. */
const normalizeDecimal = ({ coefficient, exponent }: Decimal): Decimal => {
  if (coefficient === 0n) {
    return ZERO_DECIMAL;
  }

  let normalizedCoefficient = coefficient;
  let normalizedExponent = exponent;

  while (normalizedCoefficient % DECIMAL_BASE === 0n) {
    normalizedCoefficient /= DECIMAL_BASE;
    normalizedExponent += 1;
  }

  return { coefficient: normalizedCoefficient, exponent: normalizedExponent };
};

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

/** Writes the coefficient of a decimal for a smaller exponent, so two decimals add up digitwise. */
const alignCoefficient = ({ decimal, exponent }: AlignCoefficientParams): bigint =>
  decimal.coefficient * powerOfTen(decimal.exponent - exponent);

/** Adds two exact decimals. */
const addDecimals = ({ left, right }: DecimalOperands): Decimal => {
  const exponent = Math.min(left.exponent, right.exponent);
  const coefficient =
    alignCoefficient({ decimal: left, exponent }) + alignCoefficient({ decimal: right, exponent });

  return normalizeDecimal({ coefficient, exponent });
};

/** Subtracts the right decimal from the left one. */
const subtractDecimals = ({ left, right }: DecimalOperands): Decimal =>
  addDecimals({ left, right: { ...right, coefficient: -right.coefficient } });

/** Multiplies two exact decimals. */
const multiplyDecimals = ({ left, right }: DecimalOperands): Decimal =>
  normalizeDecimal({
    coefficient: left.coefficient * right.coefficient,
    exponent: left.exponent + right.exponent
  });

/** Gives the greatest common divisor of two integers, with Euclid's algorithm; `0n` for two zeros. */
const greatestCommonDivisor = ({ left, right }: GreatestCommonDivisorParams): bigint => {
  let dividend = absolute(left);
  let divisor = absolute(right);

  while (divisor !== 0n) {
    [dividend, divisor] = [divisor, dividend % divisor];
  }

  return dividend;
};

/**
 * Gives the decimal places of a fraction whose divisor is the given positive integer: the smallest
 * power of ten it divides, as `3` for `8`, which divides `1000`.
 *
 * @returns The number of places, or `null` for a divisor with another prime factor than those of
 * ten, whose fractions never end, as `3` gives `0.333…`.
 */
const countDecimalPlaces = (divisor: bigint): number | null => {
  let rest = divisor;
  let places = 0;

  for (const factor of DECIMAL_BASE_PRIME_FACTORS) {
    let count = 0;

    while (rest % factor === 0n) {
      rest /= factor;
      count += 1;
    }

    places = Math.max(places, count);
  }

  return rest === 1n ? places : null;
};

/** Divides the left decimal by the right one; `null` when the quotient never ends or is infinite. */
const divideDecimals = ({ left, right }: DecimalOperands): Decimal | null => {
  if (right.coefficient === 0n) {
    return null;
  }

  const commonDivisor = greatestCommonDivisor({
    left: left.coefficient,
    right: right.coefficient
  });
  const isNegativeDivisor = right.coefficient < 0n;
  const reducedDividend = left.coefficient / commonDivisor;
  const numerator = isNegativeDivisor ? -reducedDividend : reducedDividend;
  const denominator = absolute(right.coefficient) / commonDivisor;
  const places = countDecimalPlaces(denominator);

  if (places === null) {
    return null;
  }

  return normalizeDecimal({
    coefficient: (numerator * powerOfTen(places)) / denominator,
    exponent: left.exponent - right.exponent - places
  });
};

/** Exact computation of each operator, keyed by its symbol. */
const EXACT_OPERATIONS: Readonly<Record<Operator, (operands: DecimalOperands) => Decimal | null>> =
  Object.freeze({
    [OPERATORS.ADD]: addDecimals,
    [OPERATORS.SUBTRACT]: subtractDecimals,
    [OPERATORS.MULTIPLY]: multiplyDecimals,
    [OPERATORS.DIVIDE]: divideDecimals
  });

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
