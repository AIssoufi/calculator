import { SECOND_MS } from './constants';

/** Parameters of {@link getSecondsLeft}. */
export interface GetSecondsLeftParams {
  /** When the countdown ends, in milliseconds since 1970. */
  until: number;
  /** The time now, in milliseconds since 1970. */
  now: number;
}

/**
 * Gives the whole seconds left before a time, as the banner counts them: 5 at the start of a delay
 * of 5 s, down to 1, never 0, which the next attempt replaces.
 *
 * @returns At least 1; 1 for a time that is not a number.
 * @example getSecondsLeft({ until: 5_000, now: 600 }); // 5
 */
export const getSecondsLeft = ({ until, now }: GetSecondsLeftParams): number => {
  const secondsLeft = Math.ceil((until - now) / SECOND_MS);

  return Number.isFinite(secondsLeft) ? Math.max(1, secondsLeft) : 1;
};
