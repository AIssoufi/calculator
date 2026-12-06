import {
  ALLOWED_PIXEL_SIZES,
  ALLOWED_PROPERTY_VALUES,
  DURATION_UNITS,
  PIXEL_UNIT,
  REASONS,
  VIEWPORT_UNITS,
  WHOLE_VIEWPORT
} from '../rules.mjs';
import {
  COLOR_FUNCTION_PATTERN,
  DIMENSION_PATTERN,
  HEX_COLOR_PATTERN,
  NAMED_COLOR_PATTERN
} from './constants.mjs';
import { sortByIndex } from './positions.mjs';

/**
 * @typedef {object} HardCodedValue
 * @property {number} index - Position of the value in the text that was read.
 * @property {string} text - The value as written, such as `#fff` or `12px`.
 * @property {string} reason - Why it is refused, one of the texts of `REASONS`.
 */

/**
 * Tells whether a dimension is one of those the design system allows by hand: zero, a hairline or
 * a ring of 1px or 2px, or the whole viewport.
 *
 * @param {{ number: number, unit: string }} params - Value and lower-case unit of the dimension.
 */
const isAllowedDimension = ({ number, unit }) => {
  const isZero = number === 0;
  const isAllowedPixelSize = unit === PIXEL_UNIT && ALLOWED_PIXEL_SIZES.includes(Math.abs(number));
  const isWholeViewport = VIEWPORT_UNITS.includes(unit) && number === WHOLE_VIEWPORT;

  return isZero || isAllowedPixelSize || isWholeViewport;
};

/**
 * Finds the matches of a pattern in a text as refused values.
 *
 * @param {{ text: string, pattern: RegExp, reason: string }} params - Text to read, global pattern
 * of the values, and why they are refused.
 * @returns {HardCodedValue[]} One entry per match.
 */
const findMatches = ({ text, pattern, reason }) =>
  [...text.matchAll(pattern)].map(match => ({ index: match.index, text: match[0], reason }));

/**
 * Finds the colors written by hand in a text: hexadecimal colors, color functions and named
 * colors.
 *
 * @param {string} text - A CSS value, or the value of a color attribute.
 * @returns {HardCodedValue[]} The colors found, in the order of the patterns.
 * @example
 * findHardCodedColors('0 0 1px #fff'); // [{ index: 8, text: '#fff', reason: REASONS.color }]
 */
export const findHardCodedColors = text => {
  if (typeof text !== 'string') {
    return [];
  }

  return [HEX_COLOR_PATTERN, COLOR_FUNCTION_PATTERN, NAMED_COLOR_PATTERN].flatMap(pattern =>
    findMatches({ text, pattern, reason: REASONS.color })
  );
};

/**
 * Finds the values written by hand in a CSS value: colors, lengths and durations, but for those
 * the design system allows (0, 1px, 2px, 100 of a viewport unit, and the values of
 * `ALLOWED_PROPERTY_VALUES` in their property). The text is expected without its comments, strings
 * and URLs, which `maskCss` blanks out.
 *
 * @param {{ value: string, property?: string }} params - The value, and its property, which some
 * allowed values depend on; a missing or non-string property allows none of them.
 * @returns {HardCodedValue[]} The values found, sorted by position.
 * @example
 * findHardCodedValues({ value: 'var(--space-2) 12px 1px', property: 'padding' });
 * // [{ index: 15, text: '12px', reason: REASONS.length }]
 */
export const findHardCodedValues = ({ value, property }) => {
  if (typeof value !== 'string') {
    return [];
  }

  const propertyName = typeof property === 'string' ? property.trim().toLowerCase() : '';
  const allowedValues = ALLOWED_PROPERTY_VALUES[propertyName] ?? [];
  const dimensions = [...value.matchAll(DIMENSION_PATTERN)]
    .filter(match => {
      const number = Number(match[1]);
      const unit = match[2].toLowerCase();
      const isAllowedForProperty = allowedValues.includes(match[0].toLowerCase());
      const isAllowed = isAllowedDimension({ number, unit }) || isAllowedForProperty;

      return !isAllowed;
    })
    .map(match => ({
      index: match.index,
      text: match[0],
      reason: DURATION_UNITS.includes(match[2].toLowerCase()) ? REASONS.duration : REASONS.length
    }));

  return sortByIndex([...findHardCodedColors(value), ...dimensions]);
};

/**
 * Finds the lengths of a media or container query that are not breakpoints of the tokens: a
 * query cannot read a variable, so it repeats the value of a breakpoint token, and only those.
 *
 * @param {{ prelude: string, breakpoints: string[] }} params - Prelude of the at-rule, such as
 * `@media (max-width: 600px)`, and the values of the breakpoint tokens, such as `600px`; a value
 * that is not a string allows nothing.
 * @returns {HardCodedValue[]} The other lengths, the colors and the durations of the prelude.
 */
export const findHardCodedBreakpoints = ({ prelude, breakpoints }) => {
  if (typeof prelude !== 'string') {
    return [];
  }

  const allowedBreakpoints = (Array.isArray(breakpoints) ? breakpoints : [])
    .filter(breakpoint => typeof breakpoint === 'string')
    .map(breakpoint => breakpoint.toLowerCase());
  const dimensions = [...prelude.matchAll(DIMENSION_PATTERN)]
    .filter(match => {
      const isZero = Number(match[1]) === 0;
      const isBreakpoint = allowedBreakpoints.includes(match[0].toLowerCase());

      return !isZero && !isBreakpoint;
    })
    .map(match => ({ index: match.index, text: match[0], reason: REASONS.breakpoint }));

  return sortByIndex([...findHardCodedColors(prelude), ...dimensions]);
};
