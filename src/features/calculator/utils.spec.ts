import type { ComputedNumber, Operator } from './types';
import {
  computeOperation,
  countDigits,
  formatComputedNumber,
  formatNumber,
  formatRoundedNumber,
  isDigit,
  isFiniteEngineNumber,
  isOperator,
  parseEntry,
  roundToOperandPrecision
} from './utils';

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

describe('isDigit', () => {
  it.each(['0', '5', '9'])('accepts the digit %j', key => {
    expect(isDigit(key)).toBe(true);
  });

  it.each(['', '.', '-', '12', 'a', ' 1', 5, null, undefined])('rejects %j', key => {
    expect(isDigit(key)).toBe(false);
  });
});

describe('isOperator', () => {
  it.each(['+', '-', '*', '/'])('accepts the operator %j', key => {
    expect(isOperator(key)).toBe(true);
  });

  it.each(['', 'x', 'X', '=', '%', 'toString', null, undefined])('rejects %j', key => {
    expect(isOperator(key)).toBe(false);
  });
});

describe('isFiniteEngineNumber', () => {
  it.each([
    '0',
    '-0',
    '0.',
    '-1250.75',
    '1.5e+16',
    '1e-7',
    '0.3333333333333333',
    '1.7976931348623157e+308'
  ])('accepts the number %j', value => {
    expect(isFiniteEngineNumber(value)).toBe(true);
  });

  it.each([
    ['an empty text', ''],
    ['a decimal comma', '1,5'],
    ['a leading point', '.5'],
    ['a plus sign', '+5'],
    ['an exponent without its sign', '1e7'],
    ['a number past the largest one', '1e+400'],
    ['Infinity', 'Infinity'],
    ['NaN', 'NaN'],
    ['a number, not a text', 1.5],
    ['null', null],
    ['undefined', undefined]
  ])('rejects %s', (_case, value) => {
    expect(isFiniteEngineNumber(value)).toBe(false);
  });
});

describe('countDigits', () => {
  it.each([
    ['', 0],
    ['0', 1],
    ['-0', 1],
    ['0.', 1],
    ['-1.05', 3],
    ['123456789', 9]
  ])('counts the digits of %j', (entry, expected) => {
    expect(countDigits(entry)).toBe(expected);
  });
});

describe('parseEntry', () => {
  it.each([
    ['7', 7],
    ['-7', -7],
    ['1.05', 1.05],
    ['0.', 0],
    ['-1.', -1],
    ['1e-7', 1e-7],
    ['1e+21', 1e21]
  ])('reads %j as %s', (entry, expected) => {
    expect(parseEntry(entry)).toBe(expected);
  });

  it.each(['', '-', '.', 'abc', undefined])('reads %j, which holds no number, as 0', entry => {
    // @ts-expect-error -- an entry of another type can still reach the helper at run time
    expect(parseEntry(entry)).toBe(0);
  });
});

describe('formatNumber', () => {
  it.each([
    [0, '0'],
    [-0, '0'],
    [5, '5'],
    [-6, '-6'],
    [1.05, '1.05'],
    [0.1 + 0.2, '0.3'],
    [2 / 3, '0.666666666667'],
    [1e21, '1e+21'],
    [1e-7, '1e-7'],
    [99999999999, '99999999999'],
    [100000000000, '100000000000'],
    [-100000000001, '-100000000001'],
    [999999999999, '999999999999'],
    [1000000000000, '1000000000000'],
    [999999999 * 9999, '9998999990001'],
    [Number.MAX_SAFE_INTEGER, '9007199254740991'],
    [-Number.MAX_SAFE_INTEGER, '-9007199254740991'],
    [2 ** 53, '9.00719925474e+15'],
    [-(2 ** 53), '-9.00719925474e+15'],
    [123456789 * 987654321, '1.21932631113e+17'],
    [1234567890123.5, '1.23456789012e+12'],
    [999999999999.5, '1e+12'],
    [123456789012.5, '1.23456789013e+11'],
    [-123456789012.5, '-1.23456789013e+11'],
    [999999999000.5, '9.99999999001e+11'],
    [123456789012.25, '1.23456789012e+11'],
    [100000000000.5, '1.00000000001e+11'],
    [99999999999.5, '99999999999.5'],
    [99999999999.99, '1e+11'],
    [123456789.1234, '123456789.123']
  ])('formats %s as %j', (value, expected) => {
    expect(formatNumber(value)).toBe(expected);
  });

  it.each([Infinity, -Infinity, NaN, '5', null, undefined])(
    'formats %o, which is not a finite number, as "0"',
    value => {
      // @ts-expect-error -- a value of another type can still reach the helper at run time
      expect(formatNumber(value)).toBe('0');
    }
  );
});

describe('formatRoundedNumber', () => {
  it.each([
    [ROUNDED_PRODUCT, '5.3700394091e+15'],
    [-ROUNDED_PRODUCT, '-5.3700394091e+15'],
    [1822124.42 * 656553388, '1.19632196131e+15'],
    [100000000000, '1e+11'],
    [-100000000000, '-1e+11'],
    [Number.MAX_SAFE_INTEGER, '9.00719925474e+15'],
    [123456789012.5, '1.23456789013e+11'],
    [99999999999.99, '1e+11']
  ])('formats %s from the threshold in exponent notation, as %j', (value, expected) => {
    expect(formatRoundedNumber(value)).toBe(expected);
  });

  it.each([
    [99999999999, '99999999999'],
    [-99999999999, '-99999999999'],
    [150, '150'],
    [0, '0'],
    [-0, '0'],
    [1 / 3, '0.333333333333'],
    [1e-7, '1e-7']
  ])('formats %s below the threshold as formatNumber does, as %j', (value, expected) => {
    expect(formatRoundedNumber(value)).toBe(expected);
  });

  it.each([Infinity, -Infinity, NaN, '5', null, undefined])(
    'formats %o, which is not a finite number, as "0"',
    value => {
      // @ts-expect-error -- a value of another type can still reach the helper at run time
      expect(formatRoundedNumber(value)).toBe('0');
    }
  );
});

describe('formatComputedNumber', () => {
  it('formats a rounded integer in exponent notation', () => {
    expect(formatComputedNumber({ value: ROUNDED_PRODUCT, isRounded: true })).toBe(
      '5.3700394091e+15'
    );
  });

  it('formats an integer the engine did not round in full', () => {
    expect(formatComputedNumber({ value: ROUNDED_PRODUCT, isRounded: false })).toBe(
      '5370039409100289'
    );
    expect(formatComputedNumber({ value: 123456710000, isRounded: false })).toBe('123456710000');
  });

  it('formats a value that is not a finite number as "0"', () => {
    expect(formatComputedNumber({ value: NaN, isRounded: true })).toBe('0');
    expect(formatComputedNumber({ value: Infinity, isRounded: false })).toBe('0');
  });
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
