import { ERROR_VALUE } from './constants';
import { formatCopiedNumber, formatDisplayNumber, formatOperator } from './format';
import { setLanguage } from '../language/language';
import { NUMBER_FORMAT } from './texts';
import { ENGLISH_NUMBER_FORMAT } from './texts.en';
import { formatNumber } from './utils';

/** Narrow no-break space U+202F, between the thousands. */
const NNBSP = '\u202F';

/** Minus sign U+2212. */
const MINUS = '\u2212';

/** Makes the app write its numbers in English; `setupTests.ts` goes back to French. */
const speakEnglish = () => {
  setLanguage({
    language: 'en',
    translations: new Map([[NUMBER_FORMAT, ENGLISH_NUMBER_FORMAT]])
  });
};

describe('formatDisplayNumber', () => {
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
    expect(formatDisplayNumber(text)).toBe(expected);
  });

  it('keeps every digit of a rounded result of the engine', () => {
    expect(formatDisplayNumber(formatNumber(123456789 * 123456789))).toBe('1,52415787502e+16');
    expect(formatDisplayNumber(formatNumber(2 / 3))).toBe('0,666666666667');
  });

  it.each([
    ['0', '0'],
    ['999', '999'],
    ['1250', '1,250'],
    ['1250.5', '1,250.5'],
    ['1234567.891', '1,234,567.891'],
    ['9007199254740991', '9,007,199,254,740,991'],
    ['0.', '0.'],
    ['1250.', '1,250.'],
    ['-1250.5', `${MINUS}1,250.5`],
    ['1.52415787502e+16', '1.52415787502e+16'],
    ['-2.5e-8', `${MINUS}2.5e${MINUS}8`]
  ])('writes %j in English', (text, expected) => {
    speakEnglish();

    expect(formatDisplayNumber(text)).toBe(expected);
  });

  it('writes the error of the engine in the language of the app', () => {
    expect(formatDisplayNumber(ERROR_VALUE)).toBe('Erreur');

    speakEnglish();

    expect(formatDisplayNumber(ERROR_VALUE)).toBe('Error');
  });

  it.each(['', '-', '.', '1,5', '1.2.3', ' 12', '12 ', '1e', 'e+5', 'Infinity', 'NaN'])(
    'leaves %j, which is not a number of the engine, unchanged',
    text => {
      expect(formatDisplayNumber(text)).toBe(text);
    }
  );

  it.each([12, null, undefined, {}])('gives an empty text for %j, which is not a string', value => {
    expect(formatDisplayNumber(value)).toBe('');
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

  it.each([
    ['2501.5', '2501.5'],
    ['1250', '1250'],
    ['0.', '0'],
    ['-1234567.5', '-1234567.5'],
    ['-2.5e-8', '-2.5e-8']
  ])('copies %j as %j in English, without the thousands separator', (text, expected) => {
    speakEnglish();

    expect(formatCopiedNumber(text)).toBe(expected);
  });

  it('copies neither the narrow no-break space nor the minus sign of the screen', () => {
    const copied = formatCopiedNumber('-1234567.5');

    expect(copied).toBe('-1234567,5');
    expect(copied).not.toContain(NNBSP);
    expect(copied).not.toContain(MINUS);
  });

  it.each([ERROR_VALUE, '', '-', '.', '1,5', '1.2.3', ' 12', '1e', 'Infinity', 'NaN'])(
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
