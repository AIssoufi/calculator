import { type RefObject, useEffect } from 'react';

import { getEffectsRuntime } from '../../../../../effects/runtime';
import type { EffectsRuntime } from '../../../../../effects/engine/types';
import { getCenter, getRect } from '../../../../../effects/utils/geometry';
import { parseTokenTime } from '../../../../../effects/utils/tokens';
import { PULSE_PERIOD_TOKEN, PULSE_SECOND_COLOR_TOKEN } from '../../constants';

/** Parameters of {@link useConnectingPulse}. */
export interface UseConnectingPulseParams {
  /** The element the rings start from: the core of the spinner. */
  ref: RefObject<HTMLElement | null>;
  /**
   * Gives the value of a CSS variable, by its name with its leading `--`, as
   * `getComputedStyle(document.documentElement).getPropertyValue` does.
   */
  readProperty: (name: string) => string;
  /** Gives the engines of the page, or `null` before they exist. @default getEffectsRuntime */
  getRuntime?: () => EffectsRuntime | null;
}

/**
 * Plays the pulse of the Connecting mockup while the page waits for the session: a ring of cyan
 * and violet particles around the spinner, and a wave in the dust, every `dur-shimmer`. The
 * engines draw nothing while the effects are off or the system asks for less motion.
 */
export const useConnectingPulse = ({
  ref,
  readProperty,
  getRuntime = getEffectsRuntime
}: UseConnectingPulseParams): void => {
  useEffect(() => {
    const periodMs = parseTokenTime(readProperty(PULSE_PERIOD_TOKEN));

    if (periodMs <= 0) {
      return;
    }

    const pulse = () => {
      const runtime = getRuntime();
      const element = ref.current;

      if (!runtime || !element) {
        return;
      }

      const center = getCenter(getRect(element));
      const { cyan } = runtime.tokens.colors;
      const violet = readProperty(PULSE_SECOND_COLOR_TOKEN).trim() || cyan;

      runtime.fx.ring({ ...center, colors: [cyan, violet] });
      runtime.ambient.wave({ ...center, color: cyan });
    };

    pulse();

    const interval = setInterval(pulse, periodMs);

    return () => {
      clearInterval(interval);
    };
  }, [ref, readProperty, getRuntime]);
};
