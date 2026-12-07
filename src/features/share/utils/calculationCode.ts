import { OPERATORS } from '../../calculator/constants';
import type { ReplayedTerm } from '../../calculator/replay';
import {
  CALCULATION_CODE_PATTERN,
  CODED_OPERATORS,
  CODED_TERM_PATTERN,
  DECODED_PLUS,
  MAX_CALCULATION_CODE_LENGTH,
  OPERATOR_CODES,
  PERCENT_CODE
} from './constants';

/*
 * The code of a calculation, the value of `c` in a shared link once decoded, such as `1250x12%`:
 *
 *   calculation = operand, operator, operand, { operator, operand }
 *   operand     = number, [ "%" ]
 *   number      = [ "-" ], ( "0" | non-zero digit, { digit } ), [ ".", { digit } ],
 *                 [ "e", ( "+" | "-" ), digit, { digit } ]
 *   operator    = "+" | "-" | "x" | "/"
 *
 * The numbers are those of the expression, as the engine writes them, with `.` for the decimal
 * point: a negative number, `0.`, `1e-7` or `1.5e+16`. A `-` right after an operand is the
 * operator, and a `-` that starts an operand is its sign: `-5--2` is −5 − (−2). `x` stands for ×.
 * A space stands for `+`, since a form decoder reads a `+` of the address as a space. The engine
 * computes the result again when a link opens: the code carries none.
 */

/** Gives the terms of a coded term: its number, as a percent or not, then its operator, if any. */
const toTerms = ({ groups = {} }: RegExpMatchArray): ReplayedTerm[] => {
  const { number = '', percent = '', operator = '' } = groups;
  const isPercent = percent === PERCENT_CODE;
  const operand: ReplayedTerm = { type: isPercent ? 'percent' : 'number', value: number };
  const followingOperator = CODED_OPERATORS.get(operator);

  return followingOperator
    ? [operand, { type: 'operator', operator: followingOperator }]
    : [operand];
};

/**
 * Reads the code of a calculation, as a shared link carries it once decoded.
 *
 * @param code - Value of `c`, decoded; any other value gives no calculation.
 * @returns The terms of the calculation, without its `=`; `null` for a code that is empty, longer
 * than 1,000 characters, without an operator, or outside the grammar, such as `1250*12` or `12%%`.
 * @example parseCalculationCode('1250x12%') // [1250, ×, 12 %]
 */
export const parseCalculationCode = (code: unknown): ReplayedTerm[] | null => {
  if (typeof code !== 'string') {
    return null;
  }

  const restoredCode = code.replaceAll(DECODED_PLUS, OPERATOR_CODES[OPERATORS.ADD]);
  const isTooLong = restoredCode.length > MAX_CALCULATION_CODE_LENGTH;

  if (isTooLong || !CALCULATION_CODE_PATTERN.test(restoredCode)) {
    return null;
  }

  return [...restoredCode.matchAll(CODED_TERM_PATTERN)].flatMap(toTerms);
};

/** Writes a term in the code of a calculation. */
const formatTerm = (term: ReplayedTerm): string => {
  if (term.type === 'operator') {
    return OPERATOR_CODES[term.operator] ?? '';
  }

  return term.type === 'percent' ? `${term.value}${PERCENT_CODE}` : term.value;
};

/**
 * Writes the code of a calculation, which {@link parseCalculationCode} reads back.
 *
 * @param terms - Terms of the calculation, without its `=`, such as those of a history entry.
 * @returns The code, not escaped for an address yet, such as `1250x12%`; `''` for no term.
 * @example formatCalculationCode(termsOf1250Times12Percent) // '1250x12%'
 */
export const formatCalculationCode = (terms: readonly ReplayedTerm[] = []): string =>
  terms.map(formatTerm).join('');
