import {
  ANY_DIGIT_PATTERN,
  DISPLAY_PRECISION_DIGITS,
  ENGINE_NUMBER_PATTERN,
  EXPONENT_FRACTION_DIGITS,
  EXPONENT_MARKER,
  MANTISSA_TRAILING_ZEROS_PATTERN,
  OPERATOR_SYMBOLS,
  POSITIVE_EXPONENT_MARKER,
  ROUNDED_INTEGER_THRESHOLD,
  SINGLE_DIGIT_PATTERN,
  ZERO_ENTRY
} from './constants';
import type { ComputedNumber, Digit, Operator } from './types';

/**
 * Tells whether a key is a single digit from `0` to `9`.
 *
 * @param key - Key pressed, any value.
 * @returns `false` for anything else, such as `'12'`, `'.'`, `5` or `undefined`.
 */
export const isDigit = (key: unknown): key is Digit =>
  typeof key === 'string' && SINGLE_DIGIT_PATTERN.test(key);

/**
 * Tells whether a key is one of the four {@link OPERATORS}.
 *
 * @param key - Key pressed, any value.
 * @returns `false` for anything else, such as `'x'` or `undefined`.
 */
export const isOperator = (key: unknown): key is Operator => OPERATOR_SYMBOLS.includes(key);

/**
 * Tells whether a value is a finite number as the engine writes it, such as `'-0.5'`, `'0.'` or
 * `'1.5e+16'`.
 *
 * @param value - Any value.
 * @returns `false` for anything else, such as `'1,5'`, `'1e+400'`, `''`, `1.5` or `undefined`.
 */
export const isFiniteEngineNumber = (value: unknown): value is string =>
  typeof value === 'string' &&
  ENGINE_NUMBER_PATTERN.test(value) &&
  Number.isFinite(Number.parseFloat(value));

/**
 * Counts the digits of an entry, leaving out its sign and its decimal point.
 *
 * @param entry - Entry of the engine, such as `'-1.05'`.
 * @returns The number of digits, `0` for an empty entry.
 */
export const countDigits = (entry: string): number => (entry.match(ANY_DIGIT_PATTERN) ?? []).length;

/**
 * Reads an entry as a number, including an unfinished one such as `'0.'` or `'-0'`.
 *
 * @param entry - Entry of the engine.
 * @returns Its value, or `0` when it holds no number, such as `''`.
 * @example parseEntry('-1.') // -1
 */
export const parseEntry = (entry: string): number => {
  const value = Number.parseFloat(entry);
  return Number.isFinite(value) ? value : 0;
};

/**
 * Tells whether a number written with an exponent keeps every digit the screen shows, as
 * `1.52415787502e+16`, so that the screen may have rounded a longer value to it.
 */
const fillsDisplayPrecision = (text: string): boolean => {
  const [mantissa = ''] = text.split(EXPONENT_MARKER);

  return countDigits(mantissa) >= DISPLAY_PRECISION_DIGITS;
};

/**
 * Tells whether a number reads as rounded from its writing alone: written with a positive
 * exponent, which the screen writes for a rounded value. Past `2^53 - 1` the engine writes exact
 * values that way too, such as `1e+21`: there, only a number whose mantissa keeps every digit the
 * screen shows, as `1.52415787502e+16`, counts as rounded. It reads a number kept or shared
 * without its rounded mark, before #182.
 *
 * @param text - Number as the engine writes it, such as `'1.23456789013e+11'`; any other value
 * reads as exact.
 * @returns Whether its writing reads as rounded.
 * @example isWrittenAsRounded('1.23456789013e+11') // true
 * @example isWrittenAsRounded('1e+21') // false
 */
export const isWrittenAsRounded = (text: unknown): boolean => {
  const hasPositiveExponent = isFiniteEngineNumber(text) && text.includes(POSITIVE_EXPONENT_MARKER);

  if (!hasPositiveExponent) {
    return false;
  }

  const isSafeMagnitude = Math.abs(parseEntry(text)) <= Number.MAX_SAFE_INTEGER;

  return isSafeMagnitude || fillsDisplayPrecision(text);
};

/**
 * Formats a rounded number for the screen, as {@link formatNumber} does a value that is not a safe
 * integer: an integer from {@link ROUNDED_INTEGER_THRESHOLD} is shown in exponent notation too, so
 * that a value the engine rounded never looks exact.
 *
 * @param value - Number to show.
 * @returns From {@link ROUNDED_INTEGER_THRESHOLD}, the exponent notation without trailing zeros;
 * any other value rounded to {@link DISPLAY_PRECISION_DIGITS} significant digits; or `'0'` for a
 * value that is not a finite number.
 * @example formatRoundedNumber(5370039409100289) // '5.3700394091e+15'
 * @example formatRoundedNumber(1 / 3) // '0.333333333333'
 */
export const formatRoundedNumber = (value: number): string => {
  if (!Number.isFinite(value)) {
    return ZERO_ENTRY;
  }

  const rounded = Number(value.toPrecision(DISPLAY_PRECISION_DIGITS));
  const integerPartFillsPrecision = Math.abs(rounded) >= ROUNDED_INTEGER_THRESHOLD;

  if (integerPartFillsPrecision) {
    return value
      .toExponential(EXPONENT_FRACTION_DIGITS)
      .replace(MANTISSA_TRAILING_ZEROS_PATTERN, '');
  }

  return String(rounded);
};

/**
 * Formats a number for the screen, rounded to {@link DISPLAY_PRECISION_DIGITS} significant digits
 * so float noise does not show. A safe integer is shown in full, as exact; a value that rounding
 * leaves without a fraction, or with wrong trailing digits, because its integer part holds all the
 * significant digits, is shown in exponent notation, so a rounded result never looks exact. A
 * result the engine knows to be rounded goes to {@link formatComputedNumber} instead.
 *
 * @param value - Number to show.
 * @returns A safe integer in full; any other value as {@link formatRoundedNumber} writes it; or
 * `'0'` for a value that is not a finite number: the engine reports those as an error before it
 * formats anything.
 * @example formatNumber(0.1 + 0.2) // '0.3'
 * @example formatNumber(123456789 * 123456789) // '1.52415787502e+16'
 */
export const formatNumber = (value: number): string =>
  Number.isSafeInteger(value) ? String(value) : formatRoundedNumber(value);

/**
 * Formats a number the engine computed for the screen: with {@link formatRoundedNumber} when it is
 * rounded, so that it never shows as an exact integer, else with {@link formatNumber}.
 *
 * @param computed - Number the engine computed, with whether it is rounded.
 * @returns The text the screen shows.
 * @example formatComputedNumber({ value: 5370039409100289, isRounded: true }) // '5.3700394091e+15'
 * @example formatComputedNumber({ value: 123456710000, isRounded: false }) // '123456710000'
 */
export const formatComputedNumber = ({ value, isRounded }: ComputedNumber): string =>
  isRounded ? formatRoundedNumber(value) : formatNumber(value);
