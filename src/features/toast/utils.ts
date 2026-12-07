import { parseTokenTime } from '../effects/utils/tokens';
import { TOAST_DURATION_TOKENS } from './constants';
import type { ShownToast } from './types';

/** Parameters of {@link getToastDuration}. */
interface GetToastDurationParams {
  /** Toast to show. */
  toast: ShownToast;
  /**
   * Gives the value of a CSS variable, by its name with its leading `--`, as
   * `getComputedStyle(document.documentElement).getPropertyValue` does.
   */
  readProperty: (name: string) => string;
}

/**
 * Gives how long a toast stays: `dur-undo` when it offers an action, such as « Annuler » or
 * « Recharger », `dur-toast` otherwise.
 *
 * @returns The time in milliseconds; 0 when the token is missing, which hides the toast at once.
 * @example getToastDuration({ toast, readProperty }) // 2200, or 5000 with an action
 */
export const getToastDuration = ({ toast, readProperty }: GetToastDurationParams): number => {
  const tokenName = toast.action ? TOAST_DURATION_TOKENS.withAction : TOAST_DURATION_TOKENS.plain;

  return parseTokenTime(readProperty(tokenName));
};
