import {
  countDigits,
  formatComputedNumber,
  formatNumber,
  formatRoundedNumber,
  isDigit,
  isFiniteEngineNumber,
  isOperator,
  isWrittenAsRounded,
  parseEntry
} from './utils';

/**
 * `9539234.09 × 562942408` as JavaScript computes it: the float lost the fraction of the exact
 * `5370039409100288.72`.
 */
const ROUNDED_PRODUCT = 9539234.09 * 562942408;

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

describe('isWrittenAsRounded', () => {
  it.each([
    '1.23456789013e+11',
    '-1.23456789013e+11',
    '1e+11',
    '9.00719925474e+15',
    '1.52415787502e+16',
    '-1.52415787502e+16',
    '1.23456789012e+20'
  ])('reads %j, written with a positive exponent, as rounded', text => {
    expect(isWrittenAsRounded(text)).toBe(true);
  });

  it.each([
    ['an exponent past 2^53 with a short mantissa', '1e+21'],
    ['an exponent past 2^53 with 11 digits', '1.2345678901e+20'],
    ['a negative exponent', '1e-7'],
    ['an integer in full', '5370039409100289'],
    ['a fraction', '0.333333333333'],
    ['zero', '0']
  ])('reads %s as exact', (_case, text) => {
    expect(isWrittenAsRounded(text)).toBe(false);
  });

  it.each(['', 'e+', '1,5e+11', '1e+400', 'Infinity', 1e11, null, undefined])(
    'reads %j, which is not a finite number as the engine writes it, as exact',
    text => {
      expect(isWrittenAsRounded(text)).toBe(false);
    }
  );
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
