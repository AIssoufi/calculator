import { DECIMAL_BASE, DECIMAL_BASE_PRIME_FACTORS, OPERATORS, ZERO_DECIMAL } from './constants';
import type { Decimal, Operator } from './types';

/*
 * The four operations on exact decimals, with `bigint`, which {@link computeExactResult} of
 * `decimal.ts` applies to the operands of the engine.
 */

/** The two exact operands of an operation. */
export interface DecimalOperands {
  /** Left operand. */
  left: Decimal;
  /** Right operand. */
  right: Decimal;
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

/**
 * Gives a power of ten as a `bigint`.
 *
 * @param exponent - Power, `0` or more.
 * @returns `10^exponent`.
 * @example powerOfTen(3) // 1000n
 */
export const powerOfTen = (exponent: number): bigint => DECIMAL_BASE ** BigInt(exponent);

/**
 * Gives the absolute value of a `bigint`.
 *
 * @param value - Integer, of any sign.
 * @returns The integer without its sign.
 * @example absolute(-5n) // 5n
 */
export const absolute = (value: bigint): bigint => (value < 0n ? -value : value);

/** Drops the trailing zeros of a coefficient, so that each number has a single writing. */
export const normalizeDecimal = ({ coefficient, exponent }: Decimal): Decimal => {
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
export const EXACT_OPERATIONS: Readonly<
  Record<Operator, (operands: DecimalOperands) => Decimal | null>
> = Object.freeze({
  [OPERATORS.ADD]: addDecimals,
  [OPERATORS.SUBTRACT]: subtractDecimals,
  [OPERATORS.MULTIPLY]: multiplyDecimals,
  [OPERATORS.DIVIDE]: divideDecimals
});
