import {
  DECIMAL_COMMA,
  DISPLAY_MINUS_SIGN,
  DISPLAY_OPERATOR_SYMBOLS,
  DISPLAY_PLUS_SIGN,
  ENGINE_NUMBER_PATTERN,
  EXPONENT_MARKER,
  MINUS_SIGN,
  THOUSANDS_GROUP_PATTERN,
  THOUSANDS_SEPARATOR
} from './constants';
import { isOperator } from './utils';

/**
 * Writes a number of the engine in French, for the screen only: a narrow no-break space U+202F
 * between the thousands, a decimal comma, and the minus sign U+2212 for a negative number or
 * exponent. It keeps every digit the engine wrote, so the precision stays the engine's. It is pure,
 * with no DOM, React, Redux or `Intl`, so the app and the server of shared sessions write numbers
 * the same way.
 *
 * @param text - A number as the engine writes it, such as `'-1250.75'`, `'0.'` or
 * `'1.52415787502e+16'`.
 * @returns The number in French; any other text, such as the error message, unchanged; `''` for a
 * value that is not a string.
 * @example formatFrenchNumber('-1250.75') // '−1 250,75'
 * @example formatFrenchNumber('1.52415787502e+16') // '1,52415787502e+16'
 */
export const formatFrenchNumber = (text: unknown): string => {
  if (typeof text !== 'string') {
    return '';
  }

  const groups = ENGINE_NUMBER_PATTERN.exec(text)?.groups;

  if (groups === undefined) {
    return text;
  }

  const { sign, integer, fraction, exponentSign, exponent } = groups;
  const signText = sign === MINUS_SIGN ? DISPLAY_MINUS_SIGN : '';
  const integerText = integer.replace(THOUSANDS_GROUP_PATTERN, THOUSANDS_SEPARATOR);
  const fractionText = fraction === undefined ? '' : DECIMAL_COMMA + fraction;
  const exponentSignText = exponentSign === MINUS_SIGN ? DISPLAY_MINUS_SIGN : DISPLAY_PLUS_SIGN;
  const exponentText = exponent === undefined ? '' : EXPONENT_MARKER + exponentSignText + exponent;

  return signText + integerText + fractionText + exponentText;
};

/**
 * Writes a number of the engine as it is copied, in a form that a spreadsheet or another
 * calculator reads back as a number: no thousands separator, a decimal comma, and the ordinary
 * minus sign of the engine (answer to Q45 of `docs/design/refonte-neon/REPONSES.md`). « Copier »
 * of the history copies this text, and so will the click on the result and Ctrl C. Like
 * {@link formatFrenchNumber}, it keeps every digit the engine wrote and is pure.
 *
 * @param text - A number as the engine writes it, such as `'-1250.75'` or `'1.23456789013e+11'`.
 * @returns The number to copy, without a comma when no digit follows it; any other text, such as
 * the error message, unchanged; `''` for a value that is not a string.
 * @example formatCopiedNumber('-1250.75') // '-1250,75'
 * @example formatCopiedNumber('1.23456789013e+11') // '1,23456789013e+11'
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
  const fractionText = hasFractionDigits ? DECIMAL_COMMA + fraction : '';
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
