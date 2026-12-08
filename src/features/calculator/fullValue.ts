import {
  DISPLAY_PRECISION_DIGITS,
  ENGINE_NUMBER_PATTERN,
  LEADING_ZEROS_PATTERN,
  MAX_EXACT_SIGNIFICANT_DIGITS,
  MINUS_SIGN
} from './constants';
import { toDecimal } from './decimal';
import type { ExpressionNumber } from './types';
import {
  formatComputedNumber,
  formatNumber,
  formatRoundedNumber,
  isFiniteEngineNumber,
  isWrittenAsRounded
} from './utils';

/*
 * The full value of a number of the expression (Q59 of `docs/design/refonte-neon/REPONSES.md`).
 * The screen shows a result rounded to 12 significant digits, while the engine goes on computing
 * with its whole value: `1 ÷ 3 =` then `× 3 =` shows `0,333333333333 × 3 = 1`. The expression, and
 * the history after it, keep that whole value besides the rounded text, and the mark of a rounded
 * number, so that « Réutiliser » and a shared link carry them, and the engine that reads them
 * again gives the same result (#182). It lives next to the engine, never in it.
 */

/** Parameters of {@link toExpressionNumber}. */
interface ToExpressionNumberParams {
  /** Number as the screen shows it, as the engine writes it, such as `'0.333333333333'`. */
  text: string;
  /**
   * Value the engine computes with: the unrounded result of a computed entry. Defaults to `null`,
   * for a typed number.
   */
  value?: number | null;
  /**
   * Whether the engine knows the number to be rounded, which the number then keeps as its mark.
   * Defaults to `false`.
   */
  isRounded?: boolean;
}

/** Parameters of {@link toComputedNumber}. */
interface ToComputedNumberParams {
  /** Number the engine computed. */
  value: number;
  /**
   * Whether the engine knows the number to be rounded, so that the screen never shows it as an
   * exact integer. Defaults to `false`.
   */
  isRounded?: boolean;
}

/** Parameters of {@link readFullValue}. */
interface ReadFullValueParams {
  /** Number as the screen shows it, as the engine writes it. */
  value: string;
  /** Full value to check, as the storage or any other source gives it. */
  fullValue: unknown;
}

/** Parameters of {@link markRounded}. */
interface MarkRoundedParams {
  /** Number of the expression, without its mark. */
  number: ExpressionNumber;
  /** Whether the number is rounded. */
  isRounded: boolean;
}

/** Parameters of {@link readSharedNumber}. */
interface ReadSharedNumberParams {
  /** Number of the code of a calculation, as the engine writes it, without its mark. */
  text: string;
  /**
   * Whether the number is rounded: its mark, or what its writing reads as without one
   * ({@link isReadAsRounded}).
   */
  isRounded: boolean;
}

/** Marks a number: `isRounded: true` for a rounded one, nothing for an exact one. */
const markRounded = ({ number, isRounded }: MarkRoundedParams): ExpressionNumber =>
  isRounded ? { ...number, isRounded: true } : number;

/**
 * Gives a number of the expression: the text the screen shows, the value the engine computed with
 * when the text rounds it, written as JavaScript writes it, with up to 17 significant digits, and
 * the mark of a rounded number.
 *
 * @returns The number, without a full value for a typed number, a value that is not finite, a
 * text that is not a number, or a value the text shows in full; without a mark when it is exact.
 * @example
 * toExpressionNumber({ text: '0.333333333333', value: 1 / 3, isRounded: true })
 * // { value: '0.333333333333', fullValue: '0.3333333333333333', isRounded: true }
 * @example toExpressionNumber({ text: '150', value: 150 }) // { value: '150' }
 */
export const toExpressionNumber = ({
  text,
  value = null,
  isRounded = false
}: ToExpressionNumberParams): ExpressionNumber => {
  const isComputedValue = typeof value === 'number' && Number.isFinite(value);
  const isRoundedByText =
    isComputedValue && isFiniteEngineNumber(text) && Number.parseFloat(text) !== value;
  const number = isRoundedByText ? { value: text, fullValue: String(value) } : { value: text };

  return markRounded({ number, isRounded });
};

/**
 * Gives a number the engine computed, such as a running total or the operand of a repeated `=`,
 * as the expression keeps it: rounded as the screen shows it, with its full value when the
 * rounding changed it, and the mark of a rounded number.
 *
 * @returns The number of the expression; `'0'` without a full value for a value that is not
 * finite, as the screen would show it.
 * @example
 * toComputedNumber({ value: 1 / 3 })
 * // { value: '0.333333333333', fullValue: '0.3333333333333333' }
 * @example
 * toComputedNumber({ value: 5370039409100289, isRounded: true })
 * // { value: '5.3700394091e+15', fullValue: '5370039409100289', isRounded: true }
 */
export const toComputedNumber = ({
  value,
  isRounded = false
}: ToComputedNumberParams): ExpressionNumber =>
  toExpressionNumber({ text: formatComputedNumber({ value, isRounded }), value, isRounded });

/**
 * Counts the significant digits of a number as the engine writes it: those of its mantissa,
 * without the zeros that start it, its trailing zeros included.
 *
 * @param text - Number as the engine writes it, such as `'0.0012'` or `'1.52415787502e+16'`.
 * @returns The count; `0` for zero, or for a text that is not a number.
 * @example countSignificantDigits('0.3333333333333333') // 16
 */
export const countSignificantDigits = (text: unknown): number => {
  const groups = typeof text === 'string' ? ENGINE_NUMBER_PATTERN.exec(text)?.groups : undefined;

  if (groups === undefined) {
    return 0;
  }

  const { integer, fraction = '' } = groups;

  return (integer + fraction).replace(LEADING_ZEROS_PATTERN, '').length;
};

/**
 * Tells whether a full value of a shared link without a rounded mark is taken for a rounded one,
 * as every link was read before #182: read as a JavaScript number, it has more significant digits,
 * trailing zeros left out, than any decimal keeps through such a number, as `1 ÷ 3` or the float
 * `5370039409100289` of `9539234.09 × 562942408`, while an exact result such as `123456789012.5`
 * has fewer. This guess may differ from the engine that computed it: since #182, a link marks such
 * a number (see `calculationCode.ts`).
 *
 * @param fullValue - Full value, as the engine writes it.
 * @returns Whether it is taken for a rounded one; `false` for a value that is not a finite number
 * as the engine writes it.
 * @example isRoundedFullValue('0.3333333333333333') // true
 * @example isRoundedFullValue('123456789012.5') // false
 */
export const isRoundedFullValue = (fullValue: unknown): boolean => {
  const decimal = isFiniteEngineNumber(fullValue) ? toDecimal(Number.parseFloat(fullValue)) : null;

  if (decimal === null) {
    return false;
  }

  const digitCount = String(decimal.coefficient).replace(MINUS_SIGN, '').length;

  return digitCount > MAX_EXACT_SIGNIFICANT_DIGITS;
};

/**
 * Tells whether a number of a shared link is the full value of a result: it has more significant
 * digits than the screen shows.
 */
const isSharedFullValue = (text: unknown): text is string =>
  countSignificantDigits(text) > DISPLAY_PRECISION_DIGITS && isFiniteEngineNumber(text);

/**
 * Tells whether a number of a shared link without a rounded mark is read as rounded, as every
 * number of a link was read before #182, and still is without a mark: a full value, of more
 * significant digits than the screen shows, as {@link isRoundedFullValue} says, any other number
 * as {@link isWrittenAsRounded} reads its writing. A link written since marks each number this
 * reading would get wrong, so that the reading of a link written before stays the same.
 *
 * @param text - Number of the code of a calculation, as the engine writes it.
 * @returns Whether it is read as rounded; `false` for a value that is not a number.
 * @example isReadAsRounded('0.3333333333333333') // true
 * @example isReadAsRounded('1.23456789013e+11') // true
 * @example isReadAsRounded('100000000') // false
 */
export const isReadAsRounded = (text: unknown): boolean =>
  isSharedFullValue(text) ? isRoundedFullValue(text) : isWrittenAsRounded(text);

/**
 * Reads a number of a shared link. One with more significant digits than the screen shows is the
 * full value of a result: the expression shows it rounded, as the one who sent the link saw it,
 * and the engine computes with it. Any other number stays as it is written, so that `1.50` keeps
 * its zero. Each keeps the rounded mark it is read with.
 *
 * @returns The number of the expression; the text alone, with its mark, for a number that is not
 * finite, which the replay then refuses.
 * @example
 * readSharedNumber({ text: '0.3333333333333333', isRounded: true })
 * // { value: '0.333333333333', fullValue: '0.3333333333333333', isRounded: true }
 * @example readSharedNumber({ text: '1.50', isRounded: false }) // { value: '1.50' }
 */
export const readSharedNumber = ({ text, isRounded }: ReadSharedNumberParams): ExpressionNumber => {
  if (!isSharedFullValue(text)) {
    return markRounded({ number: { value: text }, isRounded });
  }

  return toComputedNumber({ value: Number.parseFloat(text), isRounded });
};

/**
 * Gives a number of the history kept without its rounded mark, before #182, the mark that a link
 * then read it with ({@link isReadAsRounded}), so that its link and its replay give the same
 * result as before.
 *
 * @param number - Number of a term kept before #182.
 * @returns The number, marked when its link read it as rounded; the same number when it has a
 * mark already or reads as exact.
 * @example
 * markAsRead({ value: '1.23456789013e+11' }) // { value: '1.23456789013e+11', isRounded: true }
 */
export const markAsRead = (number: ExpressionNumber): ExpressionNumber => {
  const isMarkedRounded = number.isRounded === true;
  const needsMark = !isMarkedRounded && isReadAsRounded(number.fullValue ?? number.value);

  return needsMark ? markRounded({ number, isRounded: true }) : number;
};

/**
 * Reads the full value of a number of the expression, as the storage keeps it, written by this
 * app or altered by hand.
 *
 * @returns The full value, written as JavaScript writes it; `undefined` when it is missing, when it
 * is not a finite number, or when the screen would not show it as `value`, so that the number
 * stays as it shows.
 * @example
 * readFullValue({ value: '0.333333333333', fullValue: '0.3333333333333333' })
 * // '0.3333333333333333'
 * @example readFullValue({ value: '0.5', fullValue: '0.3333333333333333' }) // undefined
 */
export const readFullValue = ({ value, fullValue }: ReadFullValueParams): string | undefined => {
  if (!isFiniteEngineNumber(fullValue)) {
    return undefined;
  }

  const number = Number.parseFloat(fullValue);
  // A rounded integer, such as 5370039409100289, shows in exponent notation.
  const isShownAsValue = formatNumber(number) === value || formatRoundedNumber(number) === value;

  return isShownAsValue ? toExpressionNumber({ text: value, value: number }).fullValue : undefined;
};
