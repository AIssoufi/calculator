import { RESULT_CLASS, SCREEN_CLASS } from '../../constants';
import {
  LARGE_RESULT_MAX_LENGTH,
  MEDIUM_RESULT_CLASS,
  MIN_RESULT_WIDTH,
  RESULT_GLYPH_WIDTHS,
  RESULT_WIDTH_DECIMALS,
  SCREEN_ERROR_CLASS,
  UNKNOWN_GLYPH_WIDTH
} from './constants';

/** Splits a text into its characters, a pair of surrogates counting as one; none for a non-text. */
const toCharacters = (text: unknown): string[] => (typeof text === 'string' ? [...text] : []);

/**
 * Tells whether a result takes `result-md`: beyond 9 displayed characters, spaces included, on
 * every width (answer to Q24 in `REPONSES.md`).
 *
 * @param text - The result as the screen shows it, such as `'12 500 000'`.
 * @returns `true` from 10 characters; `false` for a shorter text or a value that is not a text.
 * @example isMediumResult('1 250 000') // false: 9 characters
 */
export const isMediumResult = (text: unknown): boolean =>
  toCharacters(text).length > LARGE_RESULT_MAX_LENGTH;

/**
 * Estimates the width of a result in em of its font, from the advance of each character in Chakra
 * Petch, so that the stylesheet can step its size down when it does not fit the screen.
 *
 * @param text - The result as the screen shows it.
 * @returns The width, rounded to 3 decimals, and at least 1 em, even for an empty text.
 * @example estimateResultWidth('150') // 1.592
 */
export const estimateResultWidth = (text: unknown): number => {
  const width = toCharacters(text).reduce(
    (total, character) => total + (RESULT_GLYPH_WIDTHS[character] ?? UNKNOWN_GLYPH_WIDTH),
    0
  );

  return Number(Math.max(width, MIN_RESULT_WIDTH).toFixed(RESULT_WIDTH_DECIMALS));
};

/**
 * Gives the classes of the result: `result-md` beyond 9 characters.
 *
 * @param text - The result as the screen shows it.
 * @returns The classes, separated by spaces.
 */
export const getResultClassName = (text: unknown): string =>
  isMediumResult(text) ? `${RESULT_CLASS} ${MEDIUM_RESULT_CLASS}` : RESULT_CLASS;

/**
 * Gives the classes of the screen, which turns red during an error.
 *
 * @param hasError - Whether the screen shows an error.
 * @returns The classes, separated by spaces.
 */
export const getScreenClassName = (hasError: unknown): string =>
  hasError === true ? `${SCREEN_CLASS} ${SCREEN_ERROR_CLASS}` : SCREEN_CLASS;
