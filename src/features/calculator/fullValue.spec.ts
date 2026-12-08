import {
  countSignificantDigits,
  isRoundedFullValue,
  readFullValue,
  readSharedNumber,
  toComputedNumber,
  toExpressionNumber
} from './fullValue';

/** A third, as JavaScript computes `1 / 3`. */
const THIRD = 1 / 3;

/** The square of 123456789, past the safe integers: the screen shows it in exponent notation. */
const LARGE_SQUARE = 123456789 * 123456789;

/**
 * `9539234.09 × 562942408` as JavaScript computes it: the float lost the fraction of the exact
 * `5370039409100288.72`, so the engine knows the integer to be rounded.
 */
const ROUNDED_PRODUCT = 9539234.09 * 562942408;

describe('toExpressionNumber', () => {
  it('keeps the full value of a result the text rounds', () => {
    expect(toExpressionNumber({ text: '0.333333333333', value: THIRD })).toEqual({
      value: '0.333333333333',
      fullValue: '0.3333333333333333'
    });
  });

  it('keeps the full value of a negative or large result', () => {
    expect(toExpressionNumber({ text: '-0.333333333333', value: -THIRD })).toEqual({
      value: '-0.333333333333',
      fullValue: '-0.3333333333333333'
    });
    expect(toExpressionNumber({ text: '1.52415787502e+16', value: LARGE_SQUARE })).toEqual({
      value: '1.52415787502e+16',
      fullValue: '15241578750190520'
    });
  });

  it.each([
    ['a typed number', { text: '1.50' }],
    ['a typed number, with a null value', { text: '0.', value: null }],
    ['a result the text shows in full', { text: '150', value: 150 }],
    ['a decimal result the text shows in full', { text: '-0.5', value: -0.5 }],
    ['a negative zero', { text: '-0', value: -0 }],
    ['a value that is not finite', { text: '0', value: Number.POSITIVE_INFINITY }],
    ['a value that is not a number', { text: '0', value: Number.NaN }],
    ['a text that is not a number', { text: 'Erreur', value: 1 }],
    ['an empty text', { text: '', value: 1 }]
  ])('gives no full value for %s', (_case, params) => {
    expect(toExpressionNumber(params)).toEqual({ value: params.text });
  });
});

describe('toComputedNumber', () => {
  it('rounds a computed number as the screen does, with its full value', () => {
    expect(toComputedNumber({ value: THIRD })).toEqual({
      value: '0.333333333333',
      fullValue: '0.3333333333333333'
    });
    expect(toComputedNumber({ value: 1.1 / 100 })).toEqual({
      value: '0.011',
      fullValue: '0.011000000000000001'
    });
  });

  it.each([
    [0, '0'],
    [150, '150'],
    [-1250.75, '-1250.75'],
    [1e21, '1e+21'],
    [1e-7, '1e-7']
  ])('gives %d as the screen shows it, in full', (value, text) => {
    expect(toComputedNumber({ value })).toEqual({ value: text });
  });

  it.each([Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NaN])(
    'gives 0 without a full value for %d',
    value => {
      expect(toComputedNumber({ value })).toEqual({ value: '0' });
    }
  );

  it('writes a rounded integer in exponent notation, with its full value', () => {
    expect(toComputedNumber({ value: ROUNDED_PRODUCT, isRounded: true })).toEqual({
      value: '5.3700394091e+15',
      fullValue: '5370039409100289'
    });
  });

  it('writes a rounded integer whose notation holds it as the exponent notation alone', () => {
    expect(toComputedNumber({ value: 100000000000, isRounded: true })).toEqual({ value: '1e+11' });
  });

  it.each([
    [150, '150'],
    [99999999999, '99999999999'],
    [Number.NaN, '0']
  ])('gives the rounded number %d as the screen shows it', (value, text) => {
    expect(toComputedNumber({ value, isRounded: true })).toEqual({ value: text });
  });

  it('shows an integer the engine did not round in full', () => {
    expect(toComputedNumber({ value: ROUNDED_PRODUCT, isRounded: false })).toEqual({
      value: '5370039409100289'
    });
  });
});

describe('countSignificantDigits', () => {
  it.each([
    ['0', 0],
    ['-0', 0],
    ['0.', 0],
    ['7', 1],
    ['1.50', 3],
    ['0.0012', 2],
    ['-1250.75', 6],
    ['1.52415787502e+16', 12],
    ['0.333333333333', 12],
    ['0.3333333333333333', 16],
    ['15241578750190520', 17],
    ['1.2345678901234566e-7', 17]
  ])('counts the significant digits of %j', (text, expected) => {
    expect(countSignificantDigits(text)).toBe(expected);
  });

  it.each([
    ['an empty text', ''],
    ['a decimal comma', '0,333'],
    ['a number, not a text', 0.333],
    ['null', null],
    ['undefined', undefined]
  ])('counts none in %s', (_case, text) => {
    expect(countSignificantDigits(text)).toBe(0);
  });
});

describe('isRoundedFullValue', () => {
  it.each([
    '0.3333333333333333',
    '-0.3333333333333333',
    '0.30000000000000004',
    '5370039409100289',
    '1234567890123456',
    '15241578750190520',
    '0.33333333333333333333'
  ])('takes %j, of more than 15 significant digits, for a rounded value', fullValue => {
    expect(isRoundedFullValue(fullValue)).toBe(true);
  });

  it.each([
    '123456789012.5',
    '123456789012345',
    '-123456789012345',
    '8999999910000000',
    '12345678.9000001',
    '1e+21',
    '0'
  ])('takes %j, of 15 significant digits or fewer, for an exact value', fullValue => {
    expect(isRoundedFullValue(fullValue)).toBe(false);
  });

  it.each([undefined, null, '', 'abc', '1e+400', '0,3333333333333333', 0.3333333333333333])(
    'reads %j, which is not a number as the engine writes it, as not rounded',
    fullValue => {
      expect(isRoundedFullValue(fullValue)).toBe(false);
    }
  );
});

describe('readSharedNumber', () => {
  it('reads a number past 12 significant digits as the full value of a result', () => {
    expect(readSharedNumber('0.3333333333333333')).toEqual({
      value: '0.333333333333',
      fullValue: '0.3333333333333333'
    });
    expect(readSharedNumber('-0.3333333333333333')).toEqual({
      value: '-0.333333333333',
      fullValue: '-0.3333333333333333'
    });
    expect(readSharedNumber('15241578750190520')).toEqual({
      value: '1.52415787502e+16',
      fullValue: '15241578750190520'
    });
  });

  it('writes a full value with more digits than a number holds as JavaScript writes it', () => {
    expect(readSharedNumber('0.33333333333333333333')).toEqual({
      value: '0.333333333333',
      fullValue: '0.3333333333333333'
    });
  });

  it('keeps a number with many digits that the screen shows in full as it is written', () => {
    expect(readSharedNumber('123456789012345')).toEqual({ value: '123456789012345' });
    expect(readSharedNumber('8999999910000000')).toEqual({ value: '8999999910000000' });
    expect(readSharedNumber('0.1000000000000000000')).toEqual({ value: '0.1' });
  });

  it('reads an integer of more than 15 significant digits as rounded, in exponent notation', () => {
    expect(readSharedNumber('5370039409100289')).toEqual({
      value: '5.3700394091e+15',
      fullValue: '5370039409100289'
    });
    expect(readSharedNumber('1234567890123456')).toEqual({
      value: '1.23456789012e+15',
      fullValue: '1234567890123456'
    });
  });

  it('reads an exact full value with a fraction as it shows, with its full value', () => {
    expect(readSharedNumber('123456789012.5')).toEqual({
      value: '1.23456789013e+11',
      fullValue: '123456789012.5'
    });
  });

  it.each([
    ['a typed number with its zero', '1.50'],
    ['a typed number with its point', '0.'],
    ['a typed negative zero', '-0'],
    ['a typed small number', '0.0000001'],
    ['a rounded result', '0.333333333333'],
    ['a rounded result in exponent notation', '1.23456789013e+11'],
    ['a number with 12 significant digits after zeros', '0.00000333333333333']
  ])('keeps %s as it is written', (_case, text) => {
    expect(readSharedNumber(text)).toEqual({ value: text });
  });

  it('keeps a number past the largest one as it is written, for the replay to refuse', () => {
    expect(readSharedNumber('1.0000000000000000000e+400')).toEqual({
      value: '1.0000000000000000000e+400'
    });
  });
});

describe('readFullValue', () => {
  it('keeps the full value of a number the screen shows rounded as the value', () => {
    expect(readFullValue({ value: '0.333333333333', fullValue: '0.3333333333333333' })).toBe(
      '0.3333333333333333'
    );
    expect(readFullValue({ value: '-0.333333333333', fullValue: '-0.3333333333333333' })).toBe(
      '-0.3333333333333333'
    );
    expect(readFullValue({ value: '1.52415787502e+16', fullValue: '15241578750190520' })).toBe(
      '15241578750190520'
    );
  });

  it('keeps the full value of a rounded integer the screen shows in exponent notation', () => {
    expect(readFullValue({ value: '5.3700394091e+15', fullValue: '5370039409100289' })).toBe(
      '5370039409100289'
    );
    expect(readFullValue({ value: '-1.19632196131e+15', fullValue: '-1196321961308535' })).toBe(
      '-1196321961308535'
    );
  });

  it('writes a full value with more digits than a number holds as JavaScript writes it', () => {
    expect(readFullValue({ value: '0.333333333333', fullValue: '0.33333333333333331' })).toBe(
      '0.3333333333333333'
    );
  });

  it.each([
    ['missing', '0.333333333333', undefined],
    ['null', '0.333333333333', null],
    ['a number, not a text', '0.333333333333', THIRD],
    ['an empty text', '0.333333333333', ''],
    ['written with a decimal comma', '0.333333333333', '0,3333333333333333'],
    ['not finite', '0', '1e+400'],
    ['shown otherwise by the screen', '0.333333333333', '0.5'],
    ['the value itself', '0.333333333333', '0.333333333333'],
    ['a typed number without its zero', '1.50', '1.5']
  ])('drops a full value that is %s', (_case, value, fullValue) => {
    expect(readFullValue({ value, fullValue })).toBeUndefined();
  });
});
