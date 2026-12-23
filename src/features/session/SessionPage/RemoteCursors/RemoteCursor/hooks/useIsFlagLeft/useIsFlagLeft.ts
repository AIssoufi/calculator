import { useLayoutEffect, useState } from 'react';
import type { RefObject } from 'react';
import { flushSync } from 'react-dom';

import { watchElementSize } from '../../../../../../effects/engine/environment';
import { isMoving, isNearRightEdge } from '../../utils';

/** Parameters of {@link useIsFlagLeft}. */
export interface UseIsFlagLeftParams {
  /** The cursor, whose place on the page is measured. */
  cursorRef: RefObject<HTMLElement | null>;
  /** Where the cursor goes, from 0, the left edge of the calculator, to 1, its right edge. */
  x: number;
}

/**
 * Tells on which side of a cursor its label goes, so that it never leaves the window (decision of
 * #440). The place is measured on the page, and at each frame while the cursor glides: where it
 * goes would move the label too early, out of the window on the way. It is measured again when the
 * window changes size. Each of these measures renders before the browser paints, or the label would
 * leave the window for one frame.
 *
 * @returns Whether the label goes on the left of the cursor, for want of room on its right.
 */
export const useIsFlagLeft = ({ cursorRef, x }: UseIsFlagLeftParams): boolean => {
  const [isFlagLeft, setIsFlagLeft] = useState(false);

  useLayoutEffect(() => {
    const cursor = cursorRef.current;

    if (!cursor) {
      return undefined;
    }

    let frameRequest = 0;

    const measure = () =>
      isNearRightEdge({
        cursorLeft: cursor.getBoundingClientRect().left,
        windowWidth: document.documentElement.clientWidth
      });

    const followGlide = () => {
      cancelAnimationFrame(frameRequest);

      if (isMoving(cursor)) {
        frameRequest = requestAnimationFrame(remeasure);
      }
    };

    const remeasure = () => {
      // Left to React, the render comes after the paint: a label of 128 px then leaves the window for
      // one frame, and widens the page, each time a cursor glides to the right edge.
      // eslint-disable-next-line @eslint-react/dom-no-flush-sync
      flushSync(() => setIsFlagLeft(measure()));
      followGlide();
    };

    setIsFlagLeft(measure());
    followGlide();

    const stopWatching = watchElementSize({
      element: document.documentElement,
      onResize: remeasure
    });

    return () => {
      cancelAnimationFrame(frameRequest);
      stopWatching();
    };
  }, [cursorRef, x]);

  return isFlagLeft;
};
