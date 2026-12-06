// Keeps the positions of the values found in a part of a text true in the whole text.
import { BLANK, NOT_LINE_BREAK_PATTERN } from './constants.mjs';

/**
 * @typedef {import('./values.mjs').HardCodedValue} HardCodedValue
 */

/**
 * Blanks out a part of a text, line breaks kept, so that the positions after it do not move.
 *
 * @param {string} text - Part to blank out.
 * @returns {string} Spaces of the same length, with the same line breaks; empty for a non-string.
 * @example
 * blank('a\nbc'); // ' \n  '
 */
export const blank = text =>
  typeof text === 'string' ? text.replace(NOT_LINE_BREAK_PATTERN, BLANK) : '';

/**
 * Moves the positions of values found in a part of a text to the whole text.
 *
 * @param {{ values: HardCodedValue[], offset: number }} params - Values found in the part, and
 * the position of the part in the whole text.
 * @returns {HardCodedValue[]} The same values, each moved by the offset.
 * @example
 * offsetValues({ values: [{ index: 2, text: '#fff', reason }], offset: 10 });
 * // [{ index: 12, text: '#fff', reason }]
 */
export const offsetValues = ({ values, offset }) =>
  (values ?? []).map(value => ({ ...value, index: offset + value.index }));

/**
 * Sorts values by their position in the text.
 *
 * @param {HardCodedValue[]} values - Values found, in any order.
 * @returns {HardCodedValue[]} A sorted copy of the list.
 */
export const sortByIndex = values =>
  [...(values ?? [])].sort((first, second) => first.index - second.index);
