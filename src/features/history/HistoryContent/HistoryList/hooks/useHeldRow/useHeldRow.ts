import { useEffect, useState, type PointerEvent } from 'react';

import { getHeldRowId } from '../../utils';

/** Events of the page that end a press of the pointer, which releases the row held open. */
const RELEASE_EVENTS = Object.freeze(['click', 'pointercancel'] as const);

/**
 * Keeps a row of the history open during a press of the pointer in the list, when its actions show
 * for a focus of the keyboard: the press moves the focus, which would close the row before the
 * press ends and move its target up, so that the press does nothing (journal J82). The row closes
 * once the press ends, in a click or a cancelled press such as a scroll.
 *
 * @returns The identifier of the calculation of the row held open, or `null`, and the handler of
 * `pointerdown` of the list.
 * @example const { heldId, holdFocusedRow } = useHeldRow(); <div onPointerDown={holdFocusedRow}>
 */
export const useHeldRow = () => {
  const [heldId, setHeldId] = useState<string | null>(null);

  useEffect(() => {
    if (heldId === null) {
      return;
    }

    const release = () => setHeldId(null);

    RELEASE_EVENTS.forEach(type => document.addEventListener(type, release));

    return () => {
      RELEASE_EVENTS.forEach(type => document.removeEventListener(type, release));
    };
  }, [heldId]);

  const holdFocusedRow = (event: PointerEvent<HTMLElement>) => {
    setHeldId(getHeldRowId({ list: event.currentTarget, focused: document.activeElement }));
  };

  return { heldId, holdFocusedRow };
};
