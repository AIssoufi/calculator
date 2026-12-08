import {
  computeExactResult,
  countDecimalDigits,
  matchesDecimal,
  toDecimal,
  toExactFraction,
  toSafeInteger
} from './decimal';
import type { Decimal, Operator } from './types';

/** Writes an exact decimal as a text, such as `5370039409100288.72e0`, to compare it at a glance. */
const writeDecimal = (decimal: Decimal | null): string | null =>
  decimal === null ? null : `${decimal.coefficient}e${decimal.exponent}`;

describe('toDecimal', () => {
  it.each([
    [0, '0e0'],
    [-0, '0e0'],
    [5, '5e0'],
    [-6, '-6e0'],
    [1000, '1e3'],
    [1234567.1, '12345671e-1'],
    [-0.05, '-5e-2'],
    [0.1, '1e-1'],
    [1e21, '1e21'],
    [1.5e-7, '15e-8'],
    [Number.MAX_SAFE_INTEGER, '9007199254740991e0'],
    [5e-324, '5e-324'],
    [1 / 3, '3333333333333333e-16']
  ])('reads %s as %s', (value, expected) => {
    expect(writeDecimal(toDecimal(value))).toBe(expected);
  });

  it.each([Infinity, -Infinity, NaN, '5', null, undefined])(
    'reads %o, which is not a finite number, as null',
    value => {
      // @ts-expect-error -- a value of another type can still reach the helper at run time
      expect(toDecimal(value)).toBeNull();
    }
  );
});

describe('computeExactResult', () => {
  it.each<[number, Operator, number, string]>([
    [0.1, '+', 0.2, '3e-1'],
    [0.1 * 3, '-', 0.3, '4e-17'],
    [-2, '-', 3, '-5e0'],
    [123456789012.5, '+', 0.5, '123456789013e0'],
    [5e-324, '+', 1e308, `1${'0'.repeat(631)}5e-324`],
    [1234567.1, '*', 100000, '12345671e4'],
    [9539234.09, '*', 562942408, '537003940910028872e-2'],
    [-1822124.42, '*', 656553388, '-119632196130853496e-2'],
    [0, '*', -5, '0e0'],
    [0.3, '/', 0.1, '3e0'],
    [1, '/', 8, '125e-3'],
    [-1, '/', 8, '-125e-3'],
    [1, '/', -8, '-125e-3'],
    [-1, '/', -8, '125e-3'],
    [1, '/', 80, '125e-4'],
    [7, '/', 1.25, '56e-1'],
    [0, '/', 3, '0e0'],
    [987654321, '/', 0.00000017, '58097313e8']
  ])('computes %s %s %s exactly as %s', (left, operator, right, expected) => {
    expect(writeDecimal(computeExactResult({ left, operator, right }))).toBe(expected);
  });

  it.each<[number, Operator, number]>([
    [1, '/', 3],
    [2, '/', 7],
    [987654322, '/', 0.00000017],
    [6, '/', 0],
    [0, '/', 0],
    [Infinity, '+', 1],
    [1, '*', NaN]
  ])('gives no exact result for %s %s %s', (left, operator, right) => {
    expect(computeExactResult({ left, operator, right })).toBeNull();
  });

  it.each(['x', '', 'toString', undefined])(
    'gives no exact result for the operator %j',
    operator => {
      // @ts-expect-error -- an unknown operator can still reach the helper at run time
      expect(computeExactResult({ left: 2, operator, right: 3 })).toBeNull();
    }
  );
});

describe('toSafeInteger', () => {
  it.each<[Decimal, number]>([
    [{ coefficient: 0n, exponent: 0 }, 0],
    [{ coefficient: 12345671n, exponent: 4 }, 123456710000],
    [{ coefficient: -3n, exponent: 0 }, -3],
    [{ coefficient: 9007199254740991n, exponent: 0 }, Number.MAX_SAFE_INTEGER],
    [{ coefficient: -9007199254740991n, exponent: 0 }, -Number.MAX_SAFE_INTEGER]
  ])('gives the integer of %o, %s', (decimal, expected) => {
    expect(toSafeInteger(decimal)).toBe(expected);
  });

  it.each<[string, Decimal]>([
    ['a fraction', { coefficient: 537003940910028872n, exponent: -2 }],
    ['a small fraction', { coefficient: 4n, exponent: -17 }],
    ['2^53', { coefficient: 9007199254740992n, exponent: 0 }],
    ['-2^53', { coefficient: -9007199254740992n, exponent: 0 }],
    ['1e21', { coefficient: 1n, exponent: 21 }],
    ['1e308', { coefficient: 1n, exponent: 308 }]
  ])('gives null for %s', (_case, decimal) => {
    expect(toSafeInteger(decimal)).toBeNull();
  });
});

describe('matchesDecimal', () => {
  it.each<[number, Decimal]>([
    [0.3, { coefficient: 3n, exponent: -1 }],
    [-0, { coefficient: 0n, exponent: 0 }],
    [123456710000, { coefficient: 12345671n, exponent: 4 }],
    [1e21, { coefficient: 1n, exponent: 21 }]
  ])('matches %s with %o', (value, decimal) => {
    expect(matchesDecimal({ value, decimal })).toBe(true);
  });

  it.each<[string, number, Decimal | null]>([
    [
      'a float that lost a fraction',
      5370039409100289,
      { coefficient: 537003940910028872n, exponent: -2 }
    ],
    ['float noise', 0.1 * 3, { coefficient: 3n, exponent: -1 }],
    ['a sign', -0.3, { coefficient: 3n, exponent: -1 }],
    ['an exponent', 3, { coefficient: 3n, exponent: -1 }],
    ['a missing decimal', 0.3, null],
    ['a value that is not finite', Infinity, { coefficient: 0n, exponent: 0 }],
    ['NaN', NaN, { coefficient: 0n, exponent: 0 }]
  ])('does not match %s', (_case, value, decimal) => {
    expect(matchesDecimal({ value, decimal })).toBe(false);
  });
});

describe('countDecimalDigits', () => {
  it.each<[Decimal, number]>([
    [{ coefficient: 0n, exponent: 0 }, 1],
    [{ coefficient: 3n, exponent: -1 }, 1],
    [{ coefficient: -3n, exponent: -1 }, 1],
    [{ coefficient: 12345671n, exponent: 4 }, 8],
    [{ coefficient: -537003940910028872n, exponent: -2 }, 18]
  ])('counts the significant digits of %o as %s', (decimal, expected) => {
    expect(countDecimalDigits(decimal)).toBe(expected);
  });
});

describe('toExactFraction', () => {
  it.each<[Decimal, number]>([
    [{ coefficient: 3n, exponent: -1 }, 0.3],
    [{ coefficient: -3n, exponent: -1 }, -0.3],
    [{ coefficient: 7n, exponent: -3 }, 0.007],
    [{ coefficient: 123456912456789n, exponent: -14 }, 1.23456912456789],
    [{ coefficient: -152415677625363n, exponent: -15 }, -0.152415677625363],
    [{ coefficient: 99999999999999n, exponent: -1 }, 9999999999999.9],
    [{ coefficient: 1n, exponent: -306 }, 1e-306],
    [{ coefficient: 15n, exponent: -321 }, 1.5e-320]
  ])('gives the number of %o, %s', (decimal, expected) => {
    expect(toExactFraction(decimal)).toBe(expected);
  });

  it.each<[string, Decimal]>([
    ['zero', { coefficient: 0n, exponent: 0 }],
    ['an integer', { coefficient: 12345671n, exponent: 4 }],
    ['16 significant digits', { coefficient: 1524157763907942n, exponent: -15 }],
    ['16 digits a float keeps', { coefficient: 1205632705078125n, exponent: -19 }],
    ['18 significant digits', { coefficient: 537003940910028872n, exponent: -2 }],
    ['a decimal a float rounds to 0', { coefficient: 1n, exponent: -400 }],
    ['15 digits a subnormal float loses', { coefficient: 123456789012345n, exponent: -334 }]
  ])('gives null for %s', (_case, decimal) => {
    expect(toExactFraction(decimal)).toBeNull();
  });
});
