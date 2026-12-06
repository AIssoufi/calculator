import { findHardCodedValuesInCss } from './css.mjs';
import {
  HTML_COMMENT_PATTERN,
  STYLE_ATTRIBUTE_PATTERN,
  STYLE_BLOCK_PATTERN
} from './constants.mjs';
import { blank, offsetValues, sortByIndex } from './positions.mjs';

/**
 * @typedef {import('./values.mjs').HardCodedValue} HardCodedValue
 */

/**
 * Finds the values written by hand in the styles of a page: its `<style>` blocks and the `style`
 * attributes of its elements. Comments are skipped.
 *
 * @param {{ html: string, breakpoints: string[] }} params - The page, and the values of the
 * breakpoint tokens, which media queries may repeat.
 * @returns {HardCodedValue[]} The values found, with their position in the page.
 * @example
 * findHardCodedValuesInHtml({ html: '<p style="color: red">', breakpoints: [] });
 * // [{ index: 17, text: 'red', reason: REASONS.color }]
 */
export const findHardCodedValuesInHtml = ({ html, breakpoints }) => {
  if (typeof html !== 'string') {
    return [];
  }

  const page = html.replace(HTML_COMMENT_PATTERN, blank);
  const styleBlocks = [...page.matchAll(STYLE_BLOCK_PATTERN)].map(match => ({
    css: match[1],
    start: match.index + match[0].indexOf(match[1])
  }));
  const styleAttributes = [...page.matchAll(STYLE_ATTRIBUTE_PATTERN)].map(match => ({
    css: match[2],
    start: match.index + match[0].length - match[2].length - match[1].length
  }));

  return sortByIndex(
    [...styleBlocks, ...styleAttributes].flatMap(({ css, start }) =>
      offsetValues({ values: findHardCodedValuesInCss({ css, breakpoints }), offset: start })
    )
  );
};
