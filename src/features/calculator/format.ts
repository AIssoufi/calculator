import { getTexts } from '../language/language';
import {
  DISPLAY_MINUS_SIGN,
  DISPLAY_OPERATOR_SYMBOLS,
  DISPLAY_PLUS_SIGN,
  ENGINE_NUMBER_PATTERN,
  ERROR_VALUE,
  EXPONENT_MARKER,
  MINUS_SIGN,
  THOUSANDS_GROUP_PATTERN
} from './constants';
import { NUMBER_FORMAT } from './texts';
import { isOperator } from './utils';

/**
 * Writes what the engine gives in the language of the app, for the screen only: in French, a narrow
 * no-break space U+202F between the thousands and a decimal comma; in English, a comma and a point.
 * Both use the minus sign U+2212 for a negative number or exponent. It keeps every digit the engine
 * wrote, so the precision stays the engine's. It needs no DOM, React, Redux nor `Intl`: the Worker
 * calls it too, and writes French, since it never sets the language (decision 0031).
 *
 * @param text - A number as the engine writes it, such as `'-1250.75'`, `'0.'` or
 * `'1.52415787502e+16'`, or {@link ERROR_VALUE}.
 * @returns The number, or the word for an error; any other text unchanged; `''` for a value that is
 * not a string.
 * @example formatDisplayNumber('-1250.75') // '−1 250,75', or '−1,250.75' in English
 * @example formatDisplayNumber('1.52415787502e+16') // '1,52415787502e+16' in French
 */
export const formatDisplayNumber = (text: unknown): string => {
  if (typeof text !== 'string') {
    return '';
  }

  const { thousandsSeparator, decimalMark, error } = getTexts(NUMBER_FORMAT);

  if (text === ERROR_VALUE) {
    return error;
  }

  const groups = ENGINE_NUMBER_PATTERN.exec(text)?.groups;

  if (groups === undefined) {
    return text;
  }

  const { sign, integer, fraction, exponentSign, exponent } = groups;
  const signText = sign === MINUS_SIGN ? DISPLAY_MINUS_SIGN : '';
  const integerText = integer.replace(THOUSANDS_GROUP_PATTERN, thousandsSeparator);
  const fractionText = fraction === undefined ? '' : decimalMark + fraction;
  const exponentSignText = exponentSign === MINUS_SIGN ? DISPLAY_MINUS_SIGN : DISPLAY_PLUS_SIGN;
  const exponentText = exponent === undefined ? '' : EXPONENT_MARKER + exponentSignText + exponent;

  return signText + integerText + fractionText + exponentText;
};

/**
 * Writes a number of the engine as it is copied, in a form that a spreadsheet or another
 * calculator reads back as a number: no thousands separator, the decimal mark of the language of
 * the app, and the ordinary minus sign of the engine. « Copier » of the history, the click on the
 * result and Ctrl C copy this text. Like {@link formatDisplayNumber}, it keeps every digit the
 * engine wrote.
 *
 * @param text - A number as the engine writes it, such as `'-1250.75'` or `'1.23456789013e+11'`.
 * @returns The number to copy, without a decimal mark when no digit follows it; any other text
 * unchanged; `''` for a value that is not a string.
 * @example formatCopiedNumber('-1250.75') // '-1250,75', or '-1250.75' in English
 * @example formatCopiedNumber('1.23456789013e+11') // '1,23456789013e+11' in French
 */
export const formatCopiedNumber = (text: unknown): string => {
  if (typeof text !== 'string') {
    return '';
  }

  const groups = ENGINE_NUMBER_PATTERN.exec(text)?.groups;

  if (groups === undefined) {
    return text;
  }

  const { sign, integer, fraction, exponentSign, exponent } = groups;
  const hasFractionDigits = fraction !== undefined && fraction !== '';
  const fractionText = hasFractionDigits ? getTexts(NUMBER_FORMAT).decimalMark + fraction : '';
  const exponentText = exponent === undefined ? '' : EXPONENT_MARKER + exponentSign + exponent;

  return sign + integer + fractionText + exponentText;
};

/**
 * Gives the symbol the screen shows for an operator: `+`, `−`, `×` or `÷`.
 *
 * @param operator - Operator of the engine, such as `'*'`.
 * @returns Its symbol, or `''` for anything that is not an operator.
 * @example formatOperator('/') // '÷'
 */
export const formatOperator = (operator: unknown): string =>
  isOperator(operator) ? DISPLAY_OPERATOR_SYMBOLS[operator] : '';
