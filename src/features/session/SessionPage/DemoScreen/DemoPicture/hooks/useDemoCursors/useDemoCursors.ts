import { useLayoutEffect, useState } from 'react';
import type { RefObject } from 'react';

import { watchElementSize } from '../../../../../../effects/engine/environment';
import { createCursorBoard } from '../../../../../client/cursorBoard';
import { toKeySelector } from '../../../../../client/peerFeedback';
import type { CursorSource } from '../../../../RemoteCursors';
import { DEMO_PEOPLE } from '../../../constants';
import type { DemoPosition } from '../../../types';
import { getMoment, getTargetKey } from '../../../utils';
import { placeDemoCursor } from './utils';

/** The cursors of the demonstration never turn gray: nobody of it goes away. */
const NEVER_AWAY_MS = 0;

/** Parameters of {@link useDemoCursors}. */
export interface UseDemoCursorsParams {
  /** The body of the calculator, which the positions are measured from. */
  calcRef: RefObject<HTMLElement | null>;
  /** Where the demonstration is. */
  position: DemoPosition;
}

/**
 * Moves the cursors of the two people of the demonstration: the one of the person who types to each
 * of their keys, the others at rest on the screen. The places are measured on the page, and again
 * when the calculator changes size.
 *
 * @returns What `RemoteCursors` draws them from, as it does those of a real session.
 */
export const useDemoCursors = ({ calcRef, position }: UseDemoCursorsParams): CursorSource => {
  const [board] = useState(() => createCursorBoard({ awayDelayMs: NEVER_AWAY_MS }));
  const [source] = useState<CursorSource>(() => ({
    getCursors: board.getCursors,
    subscribeCursors: board.subscribe
  }));
  const authorId = getMoment(position.momentIndex).author?.id ?? null;
  const targetKey = getTargetKey(position);

  useLayoutEffect(() => {
    const calc = calcRef.current;

    if (!calc) {
      return;
    }

    const placeCursors = () => {
      const calcBox = calc.getBoundingClientRect();
      const screenBox = (calc.querySelector('.e-screen') ?? calc).getBoundingClientRect();
      const key = targetKey && calc.querySelector(toKeySelector(targetKey));
      const keyBox = key ? key.getBoundingClientRect() : null;

      for (const { id } of DEMO_PEOPLE) {
        const cursorPosition = placeDemoCursor({
          personId: id,
          calcBox,
          screenBox,
          keyBox: id === authorId ? keyBox : null
        });

        board.move({ participantId: id, position: cursorPosition });
      }
    };

    placeCursors();

    return watchElementSize({ element: calc, onResize: placeCursors });
  }, [authorId, board, calcRef, targetKey]);

  return source;
};
