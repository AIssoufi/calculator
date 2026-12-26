import { useEffect } from 'react';
import type { RefObject } from 'react';

import { getEffectsRuntime } from '../../../../../../effects/runtime';
import { playPeerEffects } from '../../../../../client/peerFeedback';
import { readDocumentProperty } from '../../../../utils';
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
  /** Whether nothing may move: no effect plays. */
  isCalm: boolean;
}

/**
 * Plays the effects of each key that a person of the demonstration presses, in their color, as a
 * real session does for those of the others. The keypad lights the key itself, from
 * `getDemoLights`.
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

    if (isCalm || !root || !author || !key) {
      return;
    }

    playPeerEffects({
      root,
      key,
      color: author.color,
      before: getDemoState({ momentIndex, step: position.step - STEPS_PER_KEY }),
      after: getDemoState(position),
      readProperty: readDocumentProperty,
      runtime: getEffectsRuntime()
    });
  }, [calcRef, isCalm, momentIndex, pressedCount]);
};
