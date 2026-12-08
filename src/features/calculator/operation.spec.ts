import { computeOperation, roundToOperandPrecision } from './operation';
import type { ComputedNumber, Operator } from './types';

/** Operands of {@link compute}, both exact. */
interface ComputeParams {
  /** Left operand. */
  left: number;
  /** Operator to apply. */
  operator: Operator;
  /** Right operand. */
  right: number;
}

/**
 * `9539234.09 × 562942408` as JavaScript computes it: the float lost the fraction of the exact
 * `5370039409100288.72`.
 */
const ROUNDED_PRODUCT = 9539234.09 * 562942408;

/** Applies an operator to two exact operands. */
const compute = ({ left, operator, right }: ComputeParams): ComputedNumber =>
  computeOperation({
    left: { value: left, isRounded: false },
    operator,
    right: { value: right, isRounded: false }
  });

describe('roundToOperandPrecision', () => {
  it.each([
    [0.1, 0.2, 0.1 + 0.2, 0.3],
    [0.1 + 0.2, 0.3, 0.1 + 0.2 - 0.3, 0],
    [1.1 + 2.2, 3.3, 1.1 + 2.2 - 3.3, 0],
    [0.3 - 0.1, 0.2, 0.3 - 0.1 - 0.2, 0],
    [1.0000001, 1, 1.0000001 - 1, 1e-7],
    [-0.1, -0.2, -0.1 - 0.2, -0.3],
    [-0.1, 0.2, -0.1 + 0.2, 0.1],
    [0, 0.1, 0.1, 0.1],
    [1e-20, 2e-20, 1e-20 + 2e-20, 3e-20],
    [123456789, 987654321, 1111111110, 1111111110],
    [99999999999, 0.0000001, 99999999999 + 0.0000001, 99999999999],
    [100000000000, 0.1, 100000000000 + 0.1, 100000000000.1]
  ])('rounds %s and %s, giving %s, to %s', (left, right, result, expected) => {
    expect(roundToOperandPrecision({ left, right, result })).toBe(expected);
  });

  it('gives 0, not -0, for a small negative noise', () => {
    expect(roundToOperandPrecision({ left: 0.3 - 0.1, right: 0.2, result: 0.3 - 0.1 - 0.2 })).toBe(
      0
    );
  });

  it.each([
    [0, 0, 0],
    [-0, -0, -0],
    [100000000000, 0.00001, 100000000000 + 0.00001],
    [-100000000000, -0.00001, -100000000000 - 0.00001],
    [10000000000000, 0.04, 10000000000000 + 0.04],
    [123456789012345, 0.4, 123456789012345 + 0.4],
    [1e15, 0.5, 1e15 + 0.5],
    [Number.MAX_SAFE_INTEGER, -1, Number.MAX_SAFE_INTEGER - 1],
    [5e-324, 5e-324, 1e-323],
    [1e308, 1e308, Infinity],
    [-1e308, 1e308, -Infinity],
    [Infinity, 1, Infinity],
    [NaN, 1, NaN]
  ])('keeps the result of %s and %s, %s, as it is', (left, right, result) => {
    expect(roundToOperandPrecision({ left, right, result })).toBe(result);
  });
});

describe('computeOperation', () => {
  it.each<[number, Operator, number, number]>([
    [2, '+', 3, 5],
    [2, '-', 3, -1],
    [2, '*', 3, 6],
    [6, '/', 3, 2],
    [0, '-', 5, -5],
    [5, '*', 0, 0],
    [-0, '*', 5, 0],
    [0.1, '+', 0.2, 0.3],
    [1.0000001, '-', 1, 1e-7],
    [Number.MAX_SAFE_INTEGER, '-', 1, Number.MAX_SAFE_INTEGER - 1],
    [1234567.1, '*', 100000, 123456710000],
    [98765.43, '*', 10000000, 987654300000],
    [-1234567.1, '*', 100000, -123456710000],
    [123456789, '*', 1000, 123456789000],
    [123456789012.5, '+', 0.5, 123456789013],
    [0.3, '/', 0.1, 3],
    [3, '/', 0.1, 30],
    [1, '/', 8, 0.125],
    [-1, '/', -8, 0.125],
    [0, '/', 7, 0],
    [987654321, '/', 0.00000017, 5809731300000000],
    [100000000, '*', 10000000000000, 1e21]
  ])('computes %s %s %s exactly as %s', (left, operator, right, expected) => {
    expect(compute({ left, operator, right })).toEqual({ value: expected, isRounded: false });
  });

  it.each<[number, Operator, number, number]>([
    [9539234.09, '*', 562942408, 9539234.09 * 562942408],
    [1822124.42, '*', 656553388, 1822124.42 * 656553388],
    [987654322, '/', 0.00000017, 987654322 / 0.00000017],
    [123456789, '*', 123456789, 123456789 * 123456789],
    [1, '/', 3, 1 / 3],
    [0.1, '/', 3, 0.1 / 3],
    [1.23456789, '*', 1.2345678, 1.23456789 * 1.2345678],
    [9.87654321, '*', 1.0000003, 9.87654321 * 1.0000003],
    [-1.23456789, '*', 1.2345678, -1.23456789 * 1.2345678],
    [12345678.9, '+', 0.00000001, 12345678.9]
  ])('computes %s %s %s as JavaScript does, rounded', (left, operator, right, expected) => {
    expect(compute({ left, operator, right })).toEqual({ value: expected, isRounded: true });
  });

  describe('an exact result with a fraction', () => {
    it.each<[number, Operator, number, number]>([
      [0.1, '*', 3, 0.3],
      [-0.1, '*', 3, -0.3],
      [0.1, '*', -3, -0.3],
      [1.1, '*', 1.1, 1.21],
      [3, '*', 1.1, 3.3],
      [0.1, '+', 0.2, 0.3],
      [-0.1, '-', 0.2, -0.3],
      [-0.1, '+', -0.2, -0.3],
      [0.3, '-', 0.1, 0.2],
      [0.69, '/', 3, 0.23],
      [-0.69, '/', 3, -0.23],
      [0.69, '/', -3, -0.23],
      [1.21, '/', 1.1, 1.1],
      [0.7, '/', 100, 0.007],
      [0.000001, '/', 1e300, 1e-306]
    ])('computes %s %s %s as %s, without the float noise', (left, operator, right, expected) => {
      expect(compute({ left, operator, right })).toEqual({ value: expected, isRounded: false });
    });

    it.each<[number, Operator, number, number]>([
      [1.23456789, '*', 1.000001, 1.23456912456789],
      [-1.23456789, '*', 1.000001, -1.23456912456789],
      [1.23456789, '*', -0.1234567, -0.152415677625363],
      [1234567.89, '+', 0.00000001, 1234567.89000001],
      [123456.789, '-', 0.000000001, 123456.788999999]
    ])('computes %s %s %s as %s, which fills the 15 digits', (left, operator, right, expected) => {
      expect(compute({ left, operator, right })).toEqual({ value: expected, isRounded: false });
    });

    it('keeps a result of 16 digits the float holds exact, as JavaScript computes it', () => {
      expect(compute({ left: 0.123456789, operator: '/', right: 1024 })).toEqual({
        value: 0.0001205632705078125,
        isRounded: false
      });
    });

    it.each<[ComputedNumber, Operator, ComputedNumber, number]>([
      [{ value: 0.1, isRounded: true }, '*', { value: 3, isRounded: false }, 0.1 * 3],
      [{ value: 3, isRounded: false }, '*', { value: 0.1, isRounded: true }, 3 * 0.1],
      [{ value: 0.69, isRounded: true }, '/', { value: 3, isRounded: false }, 0.69 / 3],
      [{ value: 0.1 * 3, isRounded: true }, '*', { value: 10, isRounded: false }, 0.1 * 3 * 10]
    ])('computes %o %s %o as JavaScript does, rounded', (left, operator, right, expected) => {
      expect(computeOperation({ left, operator, right })).toEqual({
        value: expected,
        isRounded: true
      });
    });

    it('gives a rounded 0 for 1e-200 × 1e-200, below what a float holds', () => {
      expect(compute({ left: 1e-200, operator: '*', right: 1e-200 })).toEqual({
        value: 0,
        isRounded: true
      });
    });
  });

  it('keeps the integer whose fraction the float lost, as JavaScript computes it', () => {
    expect(compute({ left: 9539234.09, operator: '*', right: 562942408 })).toEqual({
      value: 5370039409100289,
      isRounded: true
    });
    expect(compute({ left: 1822124.42, operator: '*', right: 656553388 })).toEqual({
      value: 1196321961308535,
      isRounded: true
    });
  });

  it('drops the float noise of a difference from a rounded operand', () => {
    expect(
      computeOperation({
        left: { value: 0.1 * 3, isRounded: true },
        operator: '-',
        right: { value: 0.3, isRounded: false }
      })
    ).toEqual({ value: 0, isRounded: true });
  });

  it('keeps the exact difference of an operand held exact with more than 15 digits', () => {
    expect(compute({ left: 0.1 * 3, operator: '-', right: 0.3 })).toEqual({
      value: 4e-17,
      isRounded: false
    });
  });

  it('keeps an exact result with a fraction as JavaScript computes it', () => {
    expect(compute({ left: 123456789012.5, operator: '*', right: 1 })).toEqual({
      value: 123456789012.5,
      isRounded: false
    });
  });

  it('rounds a result computed from a rounded operand, on either side', () => {
    expect(
      computeOperation({
        left: { value: ROUNDED_PRODUCT, isRounded: true },
        operator: '+',
        right: { value: 1, isRounded: false }
      })
    ).toEqual({ value: 5370039409100290, isRounded: true });
    expect(
      computeOperation({
        left: { value: 2, isRounded: false },
        operator: '*',
        right: { value: 1 / 3, isRounded: true }
      })
    ).toEqual({ value: 2 / 3, isRounded: true });
  });

  it.each<[ComputedNumber, Operator, ComputedNumber]>([
    [{ value: 1 / 3, isRounded: true }, '*', { value: 0, isRounded: false }],
    [{ value: 0, isRounded: false }, '*', { value: ROUNDED_PRODUCT, isRounded: true }],
    [{ value: 0, isRounded: false }, '/', { value: 1 / 3, isRounded: true }]
  ])('gives an exact 0 for %o %s %o, whatever the rounded operand', (left, operator, right) => {
    expect(computeOperation({ left, operator, right })).toEqual({ value: 0, isRounded: false });
  });

  it.each<[ComputedNumber, Operator, ComputedNumber]>([
    [{ value: 0, isRounded: true }, '*', { value: 5, isRounded: false }],
    [{ value: 0, isRounded: true }, '/', { value: 5, isRounded: false }],
    [{ value: 1 / 3, isRounded: true }, '+', { value: 0, isRounded: false }],
    [{ value: 1 / 3, isRounded: true }, '-', { value: 1 / 3, isRounded: true }]
  ])('keeps %o %s %o rounded, which no exact zero gives', (left, operator, right) => {
    expect(computeOperation({ left, operator, right }).isRounded).toBe(true);
  });

  it('gives Infinity for a division by zero, for the caller to report', () => {
    expect(compute({ left: 6, operator: '/', right: 0 })).toEqual({
      value: Infinity,
      isRounded: true
    });
  });

  it('gives Infinity for a sum that overflows, for the caller to report', () => {
    expect(compute({ left: 1e308, operator: '+', right: 1e308 }).value).toBe(Infinity);
  });

  it('gives NaN for zero divided by zero, for the caller to report', () => {
    expect(compute({ left: 0, operator: '/', right: 0 }).value).toBeNaN();
  });

  it.each([
    [Infinity, '+', 1, Infinity],
    [NaN, '*', 2, NaN]
  ] satisfies [number, Operator, number, number][])(
    'computes %s %s %s as %s, rounded, for the caller to report',
    (left, operator, right, expected) => {
      expect(compute({ left, operator, right })).toEqual({ value: expected, isRounded: true });
    }
  );

  it.each(['x', '', 'toString', undefined])(
    'returns the right operand for the unknown operator %j',
    operator => {
      const right = { value: 3, isRounded: true };

      expect(
        // @ts-expect-error -- an unknown operator can still reach the helper at run time
        computeOperation({ left: { value: 2, isRounded: false }, operator, right })
      ).toBe(right);
    }
  );
});
