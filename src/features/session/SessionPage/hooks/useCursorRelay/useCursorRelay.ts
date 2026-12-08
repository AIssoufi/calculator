import { useEffect, useRef } from 'react';

import type { CursorPosition } from '../../../types';
import { CALCULATOR_BODY_SELECTOR, HOVERING_POINTER_TYPES } from './constants';
import { toCursorPosition } from './utils';

/** Parameters of {@link useCursorRelay}. */
export interface UseCursorRelayParams {
  /** Whether the pointer goes to the session, as in a session that runs. */
  isEnabled: boolean;
  /**
   * Receives where the pointer is over the calculator, or `null` once it left the calculator or
   * the window, or the tab is hidden; called at each move, which the client of the session spaces
   * out.
   */
  onMove: (position: CursorPosition | null) => void;
}

/** Finds the body of the calculator under an event, if the event happened over it. */
const findCalculatorBody = (target: EventTarget | null): Element | null =>
  target instanceof Element ? target.closest(CALCULATOR_BODY_SELECTOR) : null;

/**
 * Follows the pointer of this browser over the body of the calculator while it is enabled, as a
 * session that runs sends it to the others (decision 0016): each move of a mouse or a pen gives
 * its point in fractions of the body, and the pointer that leaves the body or the window, or a tab
 * that hides, gives `null`. A finger has no cursor, as it does not hover. Stops following when it
 * is disabled or the component goes.
 */
export const useCursorRelay = ({ isEnabled, onMove }: UseCursorRelayParams): void => {
  const onMoveRef = useRef(onMove);

  useEffect(() => {
    onMoveRef.current = onMove;
  });

  useEffect(() => {
    if (!isEnabled) {
      return undefined;
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (!HOVERING_POINTER_TYPES.includes(event.pointerType)) {
        return;
      }

      const body = findCalculatorBody(event.target);
      const position = body
        ? toCursorPosition({
            box: body.getBoundingClientRect(),
            clientX: event.clientX,
            clientY: event.clientY
          })
        : null;

      onMoveRef.current(position);
    };

    const handlePointerOut = (event: PointerEvent) => {
      const leavesWindow = event.relatedTarget === null;

      if (leavesWindow) {
        onMoveRef.current(null);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        onMoveRef.current(null);
      }
    };

    document.addEventListener('pointermove', handlePointerMove);
    document.addEventListener('pointerout', handlePointerOut);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerout', handlePointerOut);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isEnabled]);
};
