import { absolute, EXACT_OPERATIONS, normalizeDecimal, powerOfTen } from './decimalOperations';
import type { Decimal } from './types';

/** Writes a decimal from its coefficient and its exponent. */
const decimal = (coefficient: bigint, exponent: number): Decimal => ({ coefficient, exponent });

describe('powerOfTen', () => {
  it.each([
    [0, 1n],
    [1, 10n],
    [21, 10n ** 21n]
  ])('gives 10^%d as %s', (exponent, expected) => {
    expect(powerOfTen(exponent)).toBe(expected);
  });
});

describe('absolute', () => {
  it.each([
    [-5n, 5n],
    [5n, 5n],
    [0n, 0n]
  ])('gives the absolute value of %s', (value, expected) => {
    expect(absolute(value)).toBe(expected);
  });
});

describe('normalizeDecimal', () => {
  it('drops the trailing zeros of a coefficient into the exponent', () => {
    expect(normalizeDecimal(decimal(1234500n, -2))).toEqual(decimal(12345n, 0));
    expect(normalizeDecimal(decimal(-100n, 3))).toEqual(decimal(-1n, 5));
  });

  it('keeps a coefficient without trailing zeros as it is', () => {
    expect(normalizeDecimal(decimal(-7n, -1))).toEqual(decimal(-7n, -1));
  });

  it('writes zero with a zero exponent, whatever its exponent', () => {
    expect(normalizeDecimal(decimal(0n, -17))).toEqual(decimal(0n, 0));
  });
});

describe('EXACT_OPERATIONS', () => {
  it('adds and subtracts decimals of different exponents', () => {
    const left = decimal(15n, -1);
    const right = decimal(2n, 1);

    expect(EXACT_OPERATIONS['+']({ left, right })).toEqual(decimal(215n, -1));
    expect(EXACT_OPERATIONS['-']({ left, right })).toEqual(decimal(-185n, -1));
  });

  it('multiplies decimals, adding their exponents', () => {
    expect(EXACT_OPERATIONS['*']({ left: decimal(25n, -1), right: decimal(4n, 0) })).toEqual(
      decimal(1n, 1)
    );
  });

  it('divides into a finite decimal, whatever the signs', () => {
    expect(EXACT_OPERATIONS['/']({ left: decimal(1n, 0), right: decimal(-8n, 0) })).toEqual(
      decimal(-125n, -3)
    );
    expect(EXACT_OPERATIONS['/']({ left: decimal(-3n, 0), right: decimal(-4n, -1) })).toEqual(
      decimal(75n, -1)
    );
  });

  it('gives no quotient that never ends, nor a division by zero', () => {
    expect(EXACT_OPERATIONS['/']({ left: decimal(1n, 0), right: decimal(3n, 0) })).toBeNull();
    expect(EXACT_OPERATIONS['/']({ left: decimal(1n, 0), right: decimal(0n, 0) })).toBeNull();
  });

  it('divides zero into zero', () => {
    expect(EXACT_OPERATIONS['/']({ left: decimal(0n, 0), right: decimal(7n, -2) })).toEqual(
      decimal(0n, 0)
    );
  });
});
