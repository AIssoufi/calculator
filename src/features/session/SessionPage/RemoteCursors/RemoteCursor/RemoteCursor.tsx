import { useRef } from 'react';

import type { CursorPosition, ParticipantColor } from '../../../types';
import {
  AWAY_SUFFIX,
  CURSOR_ARROW_OUTLINE,
  CURSOR_ARROW_PATH,
  CURSOR_ARROW_VIEW_BOX,
  FULL_PERCENT
} from './constants';
import { useIsFlagLeft } from './hooks/useIsFlagLeft';

/** Props of {@link RemoteCursor}. */
interface RemoteCursorProps {
  /** First name of the participant, which the label cuts when it is too long. Empty by default. */
  name?: string;
  /** Color of the participant. @default 'ink' */
  color?: ParticipantColor;
  /** Where the pointer is, in fractions of the calculator. Its top left corner by default. */
  position?: CursorPosition;
  /** Whether the cursor stays still: grey, with « · inactif ». @default false */
  isAway?: boolean;
}

/** The top left corner of the calculator, for a cursor rendered without a place. */
const CORNER: CursorPosition = { x: 0, y: 0 };

/**
 * Renders the cursor of one participant: an arrow in their color and a label with their first name,
 * « Sarah · inactif » and grey once it stays still. A long first name is cut with « … » on its own,
 * so that the mention always shows (decision of #353). The label sits on the right of the arrow,
 * and on its left near the right edge of the window, which it never goes past (decision of #440).
 * Must be rendered inside the layer of `RemoteCursors`, which it is placed in.
 */
export function RemoteCursor({
  name = '',
  color = 'ink',
  position = CORNER,
  isAway = false
}: RemoteCursorProps) {
  const cursorRef = useRef<HTMLDivElement>(null);
  const isFlagLeft = useIsFlagLeft({ cursorRef, x: position.x });
  const className = ['e-cursor', `is-${color}`, isAway && 'is-away', isFlagLeft && 'is-flag-left']
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={cursorRef}
      className={className}
      style={{ left: `${position.x * FULL_PERCENT}%`, top: `${position.y * FULL_PERCENT}%` }}
    >
      <svg viewBox={CURSOR_ARROW_VIEW_BOX} aria-hidden="true">
        <path d={CURSOR_ARROW_PATH} strokeWidth={CURSOR_ARROW_OUTLINE} strokeLinejoin="round" />
      </svg>
      <span className="e-cursor__flag">
        <span className="e-cursor__name">{name}</span>
        {isAway && <span className="e-cursor__away">{AWAY_SUFFIX}</span>}
      </span>
    </div>
  );
}
