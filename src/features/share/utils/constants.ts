import { OPERATORS } from '../../calculator/constants';
import type { Operator } from '../../calculator/types';

/**
 * Longest code of a calculation that a link carries, in characters: about 60 terms of long numbers,
 * well past any calculation typed by hand, and short enough for any address bar. A longer code is
 * refused when a link opens, and never written.
 */
export const MAX_CALCULATION_CODE_LENGTH = 1000;

/** Sign of a number `%` was applied to, in the code of a calculation. */
export const PERCENT_CODE = '%';

/**
 * Escape of {@link PERCENT_CODE} in the address, `%25`: the only character of a code that a link
 * escapes, since `+`, `-`, `x`, `/`, `.`, `e` and the digits are allowed in a query.
 */
export const ESCAPED_PERCENT_CODE = encodeURIComponent(PERCENT_CODE);

/** How the code of a calculation writes each operator: `x` for ×, which a link never escapes. */
export const OPERATOR_CODES: Readonly<Record<Operator, string>> = Object.freeze({
  [OPERATORS.ADD]: '+',
  [OPERATORS.SUBTRACT]: '-',
  [OPERATORS.MULTIPLY]: 'x',
  [OPERATORS.DIVIDE]: '/'
});

/** The operators of the calculator, by the character the code of a calculation writes them with. */
export const CODED_OPERATORS: ReadonlyMap<string, Operator> = new Map(
  Object.entries(OPERATOR_CODES).map(([operator, code]) => [code, operator as Operator])
);

/**
 * A number of a code, as the engine writes it: an optional `-`, an integer part without a leading
 * zero, an optional decimal part, possibly empty (`0.`), and an optional exponent (`1.5e+16`).
 */
const NUMBER_SOURCE = String.raw`-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:e[+-][0-9]+)?`;

/** An operand of a code: a number, then `%` when the percent was applied to it. */
const OPERAND_SOURCE = `${NUMBER_SOURCE}${PERCENT_CODE}?`;

/** An operator of a code: `+`, `-`, `x` or `/`. */
const OPERATOR_SOURCE = '[-+x/]';

/**
 * A whole code of a calculation: operands joined by operators, at least one operator, so that the
 * calculation has a result to record, as the history requires (M5).
 */
export const CALCULATION_CODE_PATTERN = new RegExp(
  `^${OPERAND_SOURCE}(?:${OPERATOR_SOURCE}${OPERAND_SOURCE})+$`
);

/**
 * A term of a valid code, with its groups: the number, `%` when the percent applies to it, and the
 * operator that follows it, if any.
 */
export const CODED_TERM_PATTERN = new RegExp(
  `(?<number>${NUMBER_SOURCE})(?<percent>${PERCENT_CODE}?)(?<operator>${OPERATOR_SOURCE})?`,
  'g'
);

/**
 * What a `+` of the address becomes once decoded, a space, as a form decoder reads it: in a code,
 * it stands for `+`.
 */
export const DECODED_PLUS = ' ';

/** Characters that change the direction of the text around them, which a note never keeps. */
export const BIDI_CONTROL_PATTERN = /\p{Bidi_Control}/gu;

/** A run of spaces, line breaks or control characters, which a note keeps as one space. */
export const SPACE_RUN_PATTERN = /[\s\p{Cc}]+/gu;
