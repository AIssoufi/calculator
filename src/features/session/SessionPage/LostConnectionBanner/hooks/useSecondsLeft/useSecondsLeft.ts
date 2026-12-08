import { useEffect, useState } from 'react';

import { SECOND_MS } from '../../constants';
import { getSecondsLeft } from '../../utils';

/** Parameters of {@link useSecondsLeft}. */
export interface UseSecondsLeftParams {
  /** When the countdown ends, in milliseconds since 1970. */
  until: number;
  /** Gives the time now, in milliseconds since 1970. @default Date.now */
  now?: () => number;
}

/**
 * Counts down the whole seconds left before a time, once a second, from the render that mounts
 * it.
 *
 * @returns The seconds left, at least 1.
 */
export const useSecondsLeft = ({ until, now = Date.now }: UseSecondsLeftParams): number => {
  const [current, setCurrent] = useState(now);

  useEffect(() => {
    const interval = setInterval(() => setCurrent(now()), SECOND_MS);

    return () => {
      clearInterval(interval);
    };
  }, [now]);

  return getSecondsLeft({ until, now: current });
};
