import type { ClosedMessage } from '../../../src/features/session/types';
import { FREE_TIER_ERROR_PATTERN, UTC_DAY_MS } from '../constants';

/** Parameters of {@link createUnavailableMessage}. */
export interface CreateUnavailableMessageParams {
  /** What the Durable Object, or the call to it, threw. */
  error: unknown;
  /** The time of the failure, in milliseconds since 1970 UTC. */
  now: number;
}

/** Reads the text of what was thrown: the message of an error, a text as it is, else nothing. */
const readErrorText = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }

  return typeof error === 'string' ? error : '';
};

/**
 * Tells whether an operation of a Durable Object failed past a daily limit of the Workers Free
 * plan, which holds until 00:00 UTC.
 *
 * @param error - What the operation threw.
 * @returns `true` when its text names the free tier.
 * @example
 * isFreeTierError(new Error('Daily limit of the Durable Objects free tier reached')); // true
 * isFreeTierError(new Error('Network connection lost.')); // false
 */
export const isFreeTierError = (error: unknown): boolean =>
  FREE_TIER_ERROR_PATTERN.test(readErrorText(error));

/**
 * Gives the next 00:00 UTC, when the daily limits of the Workers Free plan start again. A time
 * at 00:00 UTC exactly gives the next day's, since a limit reached then counts in the day that
 * just started.
 *
 * @param now - The time, in milliseconds since 1970 UTC.
 * @returns The next 00:00 UTC, in milliseconds since 1970 UTC, or `null` for a time that is not
 * a finite number.
 * @example
 * getDailyResetAt(Date.UTC(2026, 11, 8, 23, 59)); // Date.UTC(2026, 11, 9)
 */
export const getDailyResetAt = (now: number): number | null => {
  if (!Number.isFinite(now)) {
    return null;
  }

  return (Math.floor(now / UTC_DAY_MS) + 1) * UTC_DAY_MS;
};

/**
 * Builds the message that tells a browser that the sessions cannot run for now, with the time
 * when they come back when a daily limit of the Workers Free plan is the cause.
 *
 * @returns The message, of reason `unavailable`, without a time when the cause is another one.
 */
export const createUnavailableMessage = ({
  error,
  now
}: CreateUnavailableMessageParams): ClosedMessage => {
  const retryAt = isFreeTierError(error) ? getDailyResetAt(now) : null;

  if (retryAt === null) {
    return { type: 'closed', reason: 'unavailable' };
  }

  return { type: 'closed', reason: 'unavailable', retryAt };
};
