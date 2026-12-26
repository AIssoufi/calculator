import { CONTAINER_AT_RULE, MEDIA_AT_RULES, SUPPORTS_AT_RULE } from '../rules.mjs';
import {
  AT_RULE_NAME_END_PATTERN,
  AT_RULE_PREFIX,
  BLOCK_START,
  DECLARATION_SEPARATOR,
  LINE_BREAK,
  STATEMENT_ENDS
} from './constants.mjs';
import { maskCss } from './css-mask.mjs';
import { offsetValues } from './positions.mjs';
import { findHardCodedBreakpoints, findHardCodedValues } from './values.mjs';

/**
 * @typedef {import('./values.mjs').HardCodedValue} HardCodedValue
 */

/**
 * A prelude or a declaration of a stylesheet, without the character that ends it.
 *
 * @typedef {object} Statement
 * @property {string} text - The statement, trimmed.
 * @property {number} start - Position of its first character in the stylesheet.
 * @property {boolean} isPrelude - Whether it opens a block, as a selector or an at-rule does.
 */

/**
 * Cuts a masked stylesheet into its statements, at each `{`, `}` and `;`. Empty ones are left out.
 *
 * @param {string} masked - The stylesheet, whose comments and strings `maskCss` blanked out.
 * @returns {Statement[]} The statements, in order.
 * @example
 * splitStatements('.a { color: red; }');
 * // [
 * //   { text: '.a', start: 0, isPrelude: true },
 * //   { text: 'color: red', start: 5, isPrelude: false }
 * // ]
 */
export const splitStatements = masked => {
  /** @type {Statement[]} */
  const statements = [];
  let statementStart = 0;

  for (let index = 0; index <= masked.length; index += 1) {
    const character = masked[index];
    const isStatementEnd = index === masked.length || STATEMENT_ENDS.includes(character);

    if (!isStatementEnd) {
      continue;
    }

    const statement = masked.slice(statementStart, index);
    const text = statement.trim();
    const start = statementStart + statement.length - statement.trimStart().length;

    if (text !== '') {
      statements.push({ text, start, isPrelude: character === BLOCK_START });
    }

    statementStart = index + 1;
  }

  return statements;
};

/**
 * Finds the values written by hand in one statement: the prelude of a media, container or
 * supports query, or the value of a declaration. Selectors and other at-rules give none.
 *
 * @param {{ statement: Statement, breakpoints: string[], containerWidths: readonly string[] }}
 * params - The statement, the values of the breakpoint tokens, which media queries may repeat, and
 * the widths that the container queries of this stylesheet may write too.
 * @returns {HardCodedValue[]} The values found, with their position in the stylesheet.
 */
const findInStatement = ({ statement, breakpoints, containerWidths }) => {
  const { text, start, isPrelude } = statement;
  const isAtRule = text.startsWith(AT_RULE_PREFIX);
  const atRuleName = isAtRule ? text.split(AT_RULE_NAME_END_PATTERN, 1)[0].toLowerCase() : '';
  const isMediaQuery = isPrelude && MEDIA_AT_RULES.includes(atRuleName);
  const isSupportsQuery = isPrelude && atRuleName === SUPPORTS_AT_RULE;

  if (isMediaQuery) {
    const isContainerQuery = atRuleName === CONTAINER_AT_RULE;
    const allowedLengths = isContainerQuery ? [...breakpoints, ...containerWidths] : breakpoints;
    const values = findHardCodedBreakpoints({ prelude: text, breakpoints: allowedLengths });

    return offsetValues({ values, offset: start });
  }

  if (isSupportsQuery) {
    return offsetValues({ values: findHardCodedValues({ value: text }), offset: start });
  }

  const separatorIndex = text.indexOf(DECLARATION_SEPARATOR);
  const isDeclaration = !isPrelude && !isAtRule && separatorIndex !== -1;

  if (!isDeclaration) {
    return [];
  }

  const value = text.slice(separatorIndex + DECLARATION_SEPARATOR.length);
  const valueStart = start + separatorIndex + DECLARATION_SEPARATOR.length;

  return offsetValues({ values: findHardCodedValues({ value }), offset: valueStart });
};

/**
 * Finds the values written by hand in a stylesheet, or in the declarations of a `style`
 * attribute: in the value of each declaration, and in the prelude of the media, container and
 * supports queries. Selectors and the other at-rules are skipped.
 *
 * @param {{ css: string, breakpoints: string[], containerWidths?: readonly string[] }} params - The
 * stylesheet, the values of the breakpoint tokens, which media queries may repeat, and the widths
 * that its container queries may write too, none by default.
 * @returns {HardCodedValue[]} The values found, with their position in the stylesheet.
 * @example
 * findHardCodedValuesInCss({ css: '.a { color: #fff; }', breakpoints: [] });
 * // [{ index: 12, text: '#fff', reason: REASONS.color }]
 */
export const findHardCodedValuesInCss = ({ css, breakpoints, containerWidths = [] }) => {
  if (typeof css !== 'string') {
    return [];
  }

  return splitStatements(maskCss(css)).flatMap(statement =>
    findInStatement({ statement, breakpoints, containerWidths })
  );
};

/**
 * Gives the line, counted from 1, of a position in a text.
 *
 * @param {{ text: string, index: number }} params - The text and the position.
 * @returns {number} The number of line breaks before the position, plus one.
 */
export const lineOf = ({ text, index }) =>
  text.slice(0, Math.max(index, 0)).split(LINE_BREAK).length;
