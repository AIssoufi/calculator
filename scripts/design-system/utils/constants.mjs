// Constants of the helpers of this folder: how they read a stylesheet, a page and a script, and the
// patterns of the values that the check refuses, built from the lists of ../rules.mjs.
import { COLOR_FUNCTIONS, DURATION_UNITS, LENGTH_UNITS, NAMED_COLORS } from '../rules.mjs';

/** Start of an at-rule, such as `@media`, and what ends its name. */
export const AT_RULE_PREFIX = '@';
export const AT_RULE_NAME_END_PATTERN = /[\s(]/;

/** Character that ends the prelude of a block, and the characters that end any statement. */
export const BLOCK_START = '{';
export const STATEMENT_ENDS = Object.freeze(['{', '}', ';']);

/** Separator of the property and the value of a declaration. */
export const DECLARATION_SEPARATOR = ':';

/** The quotes of a CSS string, and the escape character inside one. */
export const QUOTES = Object.freeze(['"', "'"]);
export const ESCAPE = '\\';

/** Openings and endings that the mask blanks out with what they hold. */
export const COMMENT_START = '/*';
export const COMMENT_END = '*/';
export const URL_OPENING = 'url(';
export const URL_END = ')';

/** Characters that may come before `url(` for it to be the function and not a part of a name. */
export const NAME_CHARACTER_PATTERN = /[\w-]/;

/** What the mask writes instead of a blanked character; line breaks stay, so lines still count. */
export const BLANK = ' ';
export const LINE_BREAK = '\n';
export const NOT_LINE_BREAK_PATTERN = /[^\n]/g;

/** A `<style>` block of a page, with the stylesheet it holds. */
export const STYLE_BLOCK_PATTERN = /<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi;

/** A `style` attribute of an element, with the declarations it holds between its quotes. */
export const STYLE_ATTRIBUTE_PATTERN = /\sstyle\s*=\s*(["'])([\s\S]*?)\1/gi;

/** A comment of a page, which holds no style. */
export const HTML_COMMENT_PATTERN = /<!--[\s\S]*?-->/g;

/** Attribute of an element, and property of a DOM element, that hold its inline style. */
export const STYLE_NAME = 'style';

/** Members of `element.style` that take a whole list of declarations or a property and a value. */
export const CSS_TEXT_NAME = 'cssText';
export const SET_PROPERTY_NAME = 'setProperty';
export const SET_ATTRIBUTE_NAME = 'setAttribute';

/** Start of the name of a custom property, to which React adds no `px`. */
export const CUSTOM_PROPERTY_PREFIX = '--';

/** An upper-case letter of a camel-case property name, which CSS writes as `-` and lower case. */
export const UPPER_CASE_PATTERN = /[A-Z]/g;

/** Extension of the scripts that hold JSX. */
export const JSX_SCRIPT_EXTENSION = '.tsx';

/** Length of a quote of a string, or of the backtick of a template. */
export const QUOTE_LENGTH = 1;

/** A hexadecimal color of 3, 4, 6 or 8 digits, alone and not inside a name. */
export const HEX_COLOR_PATTERN = /(?<![\w-])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])/gi;

/**
 * A function that writes a color by hand, such as `rgb(0 0 0 / 50%)`, with its arguments, which
 * may hold one level of parentheses, such as a `var()`; an unclosed one stops at its opening.
 */
export const COLOR_FUNCTION_PATTERN = new RegExp(
  `(?<![\\w-])(?:${COLOR_FUNCTIONS.join('|')})\\((?:(?:[^()]|\\([^()]*\\))*\\))?`,
  'gi'
);

/** A named color, alone: not a part of a name such as `--neon-red`, nor a function. */
export const NAMED_COLOR_PATTERN = new RegExp(
  `(?<![\\w-])(?:${NAMED_COLORS.join('|')})(?![\\w(-])`,
  'gi'
);

/** The units of length and of duration, as alternatives of a pattern. */
const DIMENSION_UNITS = [...LENGTH_UNITS, ...DURATION_UNITS].join('|');

/** A number followed by a unit of length or of duration, alone and not inside a name. */
export const DIMENSION_PATTERN = new RegExp(
  `(?<![\\w.#-])(-?(?:\\d+\\.?\\d*|\\.\\d+))(${DIMENSION_UNITS})(?![\\w-])`,
  'gi'
);
