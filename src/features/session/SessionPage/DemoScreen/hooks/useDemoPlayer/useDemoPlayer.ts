import { useEffect, useState } from 'react';

import { FIRST_POSITION } from '../../constants';
import type { DemoPosition } from '../../types';
import { getLastStep, getNextPosition, getStepDelay } from '../../utils';

/** Parameters of {@link useDemoPlayer}. */
interface UseDemoPlayerParams {
  /**
   * Whether nothing may move, with the effects off or reduced motion: each moment then shows its
   * final state at once. @default false
   */
  isCalm?: boolean;
}

/** What {@link useDemoPlayer} gives. */
export interface DemoPlayer {
  /** Where the demonstration is. */
  position: DemoPosition;
  /** Goes to the next moment, or back to the first one from the last, whatever still plays. */
  goNext: () => void;
}

/**
 * Plays the moments of the demonstration: the keys of a moment go one by one at the rhythm of the
 * script, then it waits, as only the visitor goes to the next moment. Nothing plays once the
 * component unmounts.
 *
 * @returns Where the demonstration is, and the way to go on.
 */
export const useDemoPlayer = ({ isCalm = false }: UseDemoPlayerParams = {}): DemoPlayer => {
  const [position, setPosition] = useState<DemoPosition>(FIRST_POSITION);
  const { momentIndex, step } = position;
  const lastStep = getLastStep(momentIndex);
  const isPlaying = !isCalm && step < lastStep;

  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    const timer = setTimeout(
      () => setPosition({ momentIndex, step: step + 1 }),
      getStepDelay(step)
    );

    return () => clearTimeout(timer);
  }, [isPlaying, momentIndex, step]);

  return {
    position: isCalm ? { momentIndex, step: lastStep } : position,
    goNext: () => setPosition(getNextPosition)
  };
};
