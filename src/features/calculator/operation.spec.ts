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
    [0.1, '*', 3, 0.1 * 3]
  ])('computes %s %s %s as JavaScript does, rounded', (left, operator, right, expected) => {
    expect(compute({ left, operator, right })).toEqual({ value: expected, isRounded: true });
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

  it('drops the float noise of a difference, which no longer is the exact difference', () => {
    expect(compute({ left: 0.1 * 3, operator: '-', right: 0.3 })).toEqual({
      value: 0,
      isRounded: true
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
