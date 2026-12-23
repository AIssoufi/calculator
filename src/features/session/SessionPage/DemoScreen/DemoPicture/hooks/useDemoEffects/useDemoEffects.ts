import { useEffect } from 'react';
import type { RefObject } from 'react';

import { getEffectsRuntime } from '../../../../../../effects/runtime';
import { lightPeerKey, playPeerEffects } from '../../../../../client/peerFeedback';
import { getInitial } from '../../../../../utils';
import { canHover, readDocumentProperty } from '../../../../utils';
import { STEPS_PER_KEY } from '../../../constants';
import { getDemoState, getMoment, getPressedKeys } from '../../../utils';

/** Parameters of {@link useDemoEffects}. */
export interface UseDemoEffectsParams {
  /** The body of the calculator, which holds the keys and the screen. */
  calcRef: RefObject<HTMLElement | null>;
  /** Index of the moment, from 0. */
  momentIndex: number;
  /** Number of keys of the moment pressed so far. */
  pressedCount: number;
  /** Whether nothing may move: the key lights, and no effect plays. */
  isCalm: boolean;
}

/**
 * Shows each key that a person of the demonstration presses as a real session shows those of the
 * others: lit in their color, with their initial where no cursor shows, and its effects in the same
 * color. The key stays lit until the next one, also at the end of the moment, which says who
 * pressed what without any motion.
 */
export const useDemoEffects = ({
  calcRef,
  momentIndex,
  pressedCount,
  isCalm
}: UseDemoEffectsParams): void => {
  useEffect(() => {
    const root = calcRef.current;
    const position = { momentIndex, step: pressedCount * STEPS_PER_KEY };
    const { author } = getMoment(momentIndex);
    const key = getPressedKeys(position).at(-1);

    if (!root || !author || !key) {
      return;
    }

    if (!isCalm) {
      playPeerEffects({
        root,
        key,
        color: author.color,
        before: getDemoState({ momentIndex, step: position.step - STEPS_PER_KEY }),
        after: getDemoState(position),
        readProperty: readDocumentProperty,
        runtime: getEffectsRuntime()
      });
    }

    return lightPeerKey({
      root,
      key,
      color: author.color,
      initial: canHover() ? null : getInitial(author.name)
    });
  }, [calcRef, isCalm, momentIndex, pressedCount]);
};
