import { OPERATORS } from '../../calculator/constants';
import { isReadAsRounded, readSharedNumber } from '../../calculator/fullValue';
import type { ReplayedTerm } from '../../calculator/replay';
import {
  CALCULATION_CODE_PATTERN,
  CODED_OPERATORS,
  CODED_TERM_PATTERN,
  DECODED_PLUS,
  EXACT_MARK,
  MAX_CALCULATION_CODE_LENGTH,
  OPERATOR_CODES,
  PERCENT_CODE,
  ROUNDED_BY_MARK,
  ROUNDED_MARK
} from './constants';

/** Parameters of {@link getMark}. */
interface GetMarkParams {
  /** Number as the code writes it, its full value when it has one. */
  number: string;
  /** Whether the number is rounded. */
  isRounded: boolean;
}

/*
 * The code of a calculation, the value of `c` in a shared link once decoded, such as `1250x12%`:
 *
 *   calculation = operand, operator, operand, { operator, operand }
 *   operand     = [ mark ], number, [ "%" ]
 *   mark        = "~" | "!"
 *   number      = [ "-" ], ( "0" | non-zero digit, { digit } ), [ ".", { digit } ],
 *                 [ "e", ( "+" | "-" ), digit, { digit } ]
 *   operator    = "+" | "-" | "x" | "/"
 *
 * The numbers are those of the expression, as the engine writes them, with `.` for the decimal
 * point: a negative number, `0.`, `1e-7` or `1.5e+16`. A number taken from a result that the
 * screen rounds is written with its full value, up to 17 significant digits, as in
 * `0.3333333333333333x3` (Q59): a number with more than 12 significant digits is read back as
 * such a value, which the expression shows rounded and the engine computes with. A number without
 * a mark is read as rounded or exact from its writing, as every link was read before #182
 * (`isReadAsRounded`): a full value past 15 significant digits, trailing zeros left out, or a
 * number written with a positive exponent below `2^53` or with the 12 digits of the screen. A
 * number whose writing would be read otherwise carries a mark before it, `~` for a rounded one,
 * as in `~100000000x1000`, `!` for an exact one, as in `!1234567890123456+1` (#182): a link
 * written before #182 reads as it did, and one written since gives back the result of its row.
 * The mark comes before the number, since many apps leave a `~` or a `!` that ends an address out
 * of its link. A `-` right after an operand is the operator, and a `-` that starts an operand is
 * its sign: `-5--2` is −5 − (−2). `x` stands for ×. A space stands for `+`, since a form decoder
 * reads a `+` of the address as a space. The engine computes the result again when a link opens:
 * the code carries none.
 */

/** Gives the terms of a coded term: its number, as a percent or not, then its operator, if any. */
const toTerms = ({ groups = {} }: RegExpMatchArray): ReplayedTerm[] => {
  const { mark = '', number = '', percent = '', operator = '' } = groups;
  const isPercent = percent === PERCENT_CODE;
  const isRounded = ROUNDED_BY_MARK.get(mark) ?? isReadAsRounded(number);
  const operand: ReplayedTerm = {
    type: isPercent ? 'percent' : 'number',
    ...readSharedNumber({ text: number, isRounded })
  };
  const followingOperator = CODED_OPERATORS.get(operator);

  return followingOperator
    ? [operand, { type: 'operator', operator: followingOperator }]
    : [operand];
};

/**
 * Reads the code of a calculation, as a shared link carries it once decoded.
 *
 * @param code - Value of `c`, decoded; any other value gives no calculation.
 * @returns The terms of the calculation, without its `=`, a number with more than 12 significant
 * digits rounded with its full value; `null` for a code that is empty, longer than 1,000
 * characters, without an operator, or outside the grammar, such as `1250*12` or `12%%`.
 * @example parseCalculationCode('1250x12%') // [1250, ×, 12 %]
 * @example
 * parseCalculationCode('0.3333333333333333x3') // [0.333333333333 (0.3333333333333333), ×, 3]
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

/**
 * Gives the mark a number takes in the code of a calculation: none when its writing reads as what
 * it is, else `~` for a rounded number and `!` for an exact one.
 */
const getMark = ({ number, isRounded }: GetMarkParams): string => {
  if (isRounded === isReadAsRounded(number)) {
    return '';
  }

  return isRounded ? ROUNDED_MARK : EXACT_MARK;
};

/**
 * Writes a term in the code of a calculation: a number with its full value when it has one, and
 * its rounded mark when its writing would be read otherwise, so that the engine that opens the
 * link computes as the one that wrote it.
 */
const formatTerm = (term: ReplayedTerm): string => {
  if (term.type === 'operator') {
    return OPERATOR_CODES[term.operator] ?? '';
  }

  const number = term.fullValue ?? term.value;
  const markedNumber = getMark({ number, isRounded: term.isRounded === true }) + number;

  return term.type === 'percent' ? `${markedNumber}${PERCENT_CODE}` : markedNumber;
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
