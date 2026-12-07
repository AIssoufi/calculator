import { ERROR_MESSAGE } from './constants';
import { formatCopiedNumber, formatFrenchNumber, formatOperator } from './format';
import { formatNumber } from './utils';

/** Narrow no-break space U+202F, between the thousands. */
const NNBSP = '\u202F';

/** Minus sign U+2212. */
const MINUS = '\u2212';

describe('formatFrenchNumber', () => {
  it.each([
    ['0', '0'],
    ['7', '7'],
    ['999', '999'],
    ['1250', `1${NNBSP}250`],
    ['123456789', `123${NNBSP}456${NNBSP}789`],
    ['9007199254740991', `9${NNBSP}007${NNBSP}199${NNBSP}254${NNBSP}740${NNBSP}991`],
    ['1250.75', `1${NNBSP}250,75`],
    ['0.123456789', '0,123456789'],
    ['0.', '0,'],
    ['12.', '12,'],
    ['0.0', '0,0'],
    ['-0', `${MINUS}0`],
    ['-0.', `${MINUS}0,`],
    ['-5', `${MINUS}5`],
    ['-1250.5', `${MINUS}1${NNBSP}250,5`],
    ['1.52415787502e+16', '1,52415787502e+16'],
    ['1e+21', '1e+21'],
    ['-1.23456789013e+11', `${MINUS}1,23456789013e+11`],
    ['1e-7', `1e${MINUS}7`],
    ['-2.5e-8', `${MINUS}2,5e${MINUS}8`]
  ])('writes %j in French', (text, expected) => {
    expect(formatFrenchNumber(text)).toBe(expected);
  });

  it('keeps every digit of a rounded result of the engine', () => {
    expect(formatFrenchNumber(formatNumber(123456789 * 123456789))).toBe('1,52415787502e+16');
    expect(formatFrenchNumber(formatNumber(2 / 3))).toBe('0,666666666667');
  });

  it.each([
    ERROR_MESSAGE,
    '',
    '-',
    '.',
    '1,5',
    '1.2.3',
    ' 12',
    '12 ',
    '1e',
    'e+5',
    'Infinity',
    'NaN'
  ])('leaves %j, which is not a number of the engine, unchanged', text => {
    expect(formatFrenchNumber(text)).toBe(text);
  });

  it.each([12, null, undefined, {}])('gives an empty text for %j, which is not a string', value => {
    expect(formatFrenchNumber(value)).toBe('');
  });
});

describe('formatCopiedNumber', () => {
  it.each([
    ['0', '0'],
    ['7', '7'],
    ['1250', '1250'],
    ['9007199254740991', '9007199254740991'],
    ['1250.75', '1250,75'],
    ['0.123456789', '0,123456789'],
    ['0.0', '0,0'],
    ['0.', '0'],
    ['12.', '12'],
    ['-0', '-0'],
    ['-7.25', '-7,25'],
    ['-1250.5', '-1250,5'],
    ['1.23456789013e+11', '1,23456789013e+11'],
    ['1e+21', '1e+21'],
    ['-1.23456789013e+11', '-1,23456789013e+11'],
    ['1e-7', '1e-7'],
    ['-2.5e-8', '-2,5e-8']
  ])('copies %j as %j, without the thousands separator or the sign U+2212', (text, expected) => {
    expect(formatCopiedNumber(text)).toBe(expected);
  });

  it('keeps every digit of a rounded result of the engine', () => {
    expect(formatCopiedNumber(formatNumber(123456789 * 123456789))).toBe('1,52415787502e+16');
    expect(formatCopiedNumber(formatNumber(-2 / 3))).toBe('-0,666666666667');
  });

  it('copies neither the narrow no-break space nor the minus sign of the screen', () => {
    const copied = formatCopiedNumber('-1234567.5');

    expect(copied).toBe('-1234567,5');
    expect(copied).not.toContain(NNBSP);
    expect(copied).not.toContain(MINUS);
  });

  it.each([ERROR_MESSAGE, '', '-', '.', '1,5', '1.2.3', ' 12', '1e', 'Infinity', 'NaN'])(
    'leaves %j, which is not a number of the engine, unchanged',
    text => {
      expect(formatCopiedNumber(text)).toBe(text);
    }
  );

  it.each([12, null, undefined, {}])('gives an empty text for %j, which is not a string', value => {
    expect(formatCopiedNumber(value)).toBe('');
  });
});

describe('formatOperator', () => {
  it.each([
    ['+', '+'],
    ['-', MINUS],
    ['*', '×'],
    ['/', '÷']
  ])('shows %j as %j', (operator, expected) => {
    expect(formatOperator(operator)).toBe(expected);
  });

  it.each(['', 'x', '=', '%', null, undefined])('gives an empty text for %j', operator => {
    expect(formatOperator(operator)).toBe('');
  });
});
