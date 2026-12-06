import {
  CODE_POINT_MIN_DIGITS,
  CODE_POINT_PAD,
  CODE_POINT_PREFIX,
  HEXADECIMAL,
  MAX_CODE_POINT,
  RANGE_END_SEPARATOR,
  RANGE_SEPARATOR
} from './constants.mjs';

/**
 * Tells whether a value is a Unicode code point: an integer from 0 to U+10FFFF.
 *
 * @param {unknown} value - Any value.
 * @returns {boolean} `false` for a fraction, a negative number, a value past U+10FFFF or a
 * non-number.
 */
export const isCodePoint = value =>
  Number.isInteger(value) && /** @type {number} */ (value) >= 0 && value <= MAX_CODE_POINT;

/**
 * Gives the code points of the characters of a text, in order, a character outside the Basic
 * Multilingual Plane counting once.
 *
 * @param {string} text - Characters to read.
 * @returns {number[]} One code point per character; none for an empty or non-string value.
 * @example
 * codePointsOf('×÷'); // [0xd7, 0xf7]
 */
export const codePointsOf = text =>
  typeof text === 'string' ? [...text].map(character => character.codePointAt(0) ?? 0) : [];

/**
 * Gives every code point from a first one to a last one, both included.
 *
 * @param {{ first: number, last: number }} params - First and last code points of the range.
 * @returns {number[]} The range in ascending order; empty when the bounds are not code points or
 * when the first comes after the last.
 * @example
 * rangeOfCodePoints({ first: 0x30, last: 0x39 }); // the ten digits
 */
export const rangeOfCodePoints = ({ first, last }) => {
  const areBoundsValid = isCodePoint(first) && isCodePoint(last) && first <= last;

  if (!areBoundsValid) {
    return [];
  }

  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
};

/**
 * Writes a code point as Unicode does, with at least four upper-case hexadecimal digits.
 *
 * @param {number} codePoint - The code point.
 * @returns {string} Such as `U+202F` or `U+1F600`.
 * @throws {RangeError} When the value is not a code point.
 */
export const formatCodePoint = codePoint => {
  if (!isCodePoint(codePoint)) {
    throw new RangeError(`${String(codePoint)} is not a Unicode code point`);
  }

  const digits = codePoint.toString(HEXADECIMAL).toUpperCase();

  return `${CODE_POINT_PREFIX}${digits.padStart(CODE_POINT_MIN_DIGITS, CODE_POINT_PAD)}`;
};

/**
 * Writes a range of code points as `fonttools subset` reads it: one code point alone, or the
 * first one and the digits of the last one, as `U+0020-007E`.
 *
 * @param {{ first: number, last: number }} params - First and last code points of the range.
 * @returns {string} The written range.
 */
const formatRange = ({ first, last }) => {
  if (first === last) {
    return formatCodePoint(first);
  }

  const lastDigits = formatCodePoint(last).slice(CODE_POINT_PREFIX.length);

  return `${formatCodePoint(first)}${RANGE_END_SEPARATOR}${lastDigits}`;
};

/**
 * Writes code points as the comma-separated ranges that the `--unicodes` option of `fonttools
 * subset` reads: consecutive code points become one `U+XXXX-YYYY` range, duplicates count once.
 *
 * @param {number[]} codePoints - Code points, in any order.
 * @returns {string} Such as `U+0020-007E,U+00D7`; empty for an empty list.
 * @throws {RangeError} When a value is not a code point.
 * @example
 * formatUnicodeRanges([0x22, 0x20, 0x21, 0xd7]); // 'U+0020-0022,U+00D7'
 */
export const formatUnicodeRanges = codePoints => {
  const sortedCodePoints = [...new Set(codePoints)].sort((first, second) => first - second);
  /** @type {{ first: number, last: number }[]} */
  const ranges = [];

  for (const codePoint of sortedCodePoints) {
    const lastRange = ranges.at(-1);
    const continuesLastRange = lastRange !== undefined && codePoint === lastRange.last + 1;

    if (continuesLastRange) {
      lastRange.last = codePoint;
    } else {
      ranges.push({ first: codePoint, last: codePoint });
    }
  }

  return ranges.map(formatRange).join(RANGE_SEPARATOR);
};
