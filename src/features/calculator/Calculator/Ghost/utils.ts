import { GHOST_HIDDEN_RESULT, GHOST_MAX_LENGTH } from './constants';

/**
 * Gives the text of the ghost digit (`Ghost` guideline of the design system): the result as the
 * screen shows it, empty at 0 and beyond 5 characters.
 *
 * @param result - The result as the screen writes it, such as `'150'` or `'−2,5'`.
 * @returns The text to repeat, or `''` when the ghost digit stays empty or the result is not a text.
 * @example getGhostText('150') // '150'
 */
export const getGhostText = (result: unknown): string => {
  if (typeof result !== 'string') {
    return '';
  }

  const isTooLong = [...result].length > GHOST_MAX_LENGTH;
  const isAtRest = result === GHOST_HIDDEN_RESULT;

  return isTooLong || isAtRest ? '' : result;
};
