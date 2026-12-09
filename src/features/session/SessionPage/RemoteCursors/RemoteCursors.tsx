import { useSyncExternalStore } from 'react';

import type { PeerCursor, SessionController } from '../../client/types';
import type { Participant } from '../../types';
import {
  AWAY_SUFFIX,
  CURSOR_ARROW_OUTLINE,
  CURSOR_ARROW_PATH,
  CURSOR_ARROW_VIEW_BOX,
  FULL_PERCENT
} from './constants';
import { toShownCursors } from './utils';
import './RemoteCursors.css';

/** Where the cursors of the others come from: the client of the session. */
export type CursorSource = Pick<SessionController, 'getCursors' | 'subscribeCursors'>;

/** Props of {@link RemoteCursors}. */
interface RemoteCursorsProps {
  /** The client of the session, whose cursors the layer follows. No cursor by default. */
  source?: CursorSource;
  /** The participants, whose first names and colors the cursors take. None by default. */
  participants?: readonly Participant[];
}

/** No cursor, the same array each time. */
const NO_CURSORS: readonly PeerCursor[] = [];

/** A source without cursors, for a layer rendered without one. */
const NO_SOURCE: CursorSource = {
  getCursors: () => NO_CURSORS,
  subscribeCursors: () => () => {}
};

/**
 * Renders the cursors of the other participants of a session over the body of the calculator
 * (`Presence` guideline, Collab mockup): an arrow in the color of each one, with a label holding
 * their first name, placed in fractions of the body so that screens of different sizes agree, its
 * moves smoothed over `dur-cursor`. A cursor that stays still for `dur-away` goes grey, « Sarah ·
 * inactif »: a long first name is cut with « … » on its own, so that the mention always shows
 * (decision of #353). The layer is hidden from screen readers, which never hear the others move
 * (R16), and from screens whose pointer does not hover, such as a phone, which show the initial on
 * the keys instead. It follows the cursors itself, so that a move renders the layer only, not the
 * page. Must be rendered inside the body of the calculator.
 */
export function RemoteCursors({ source = NO_SOURCE, participants = [] }: RemoteCursorsProps) {
  const cursors = useSyncExternalStore(source.subscribeCursors, source.getCursors);
  const shownCursors = toShownCursors({ cursors, participants });

  if (shownCursors.length === 0) {
    return null;
  }

  return (
    <div className="remote-cursors" aria-hidden="true">
      {shownCursors.map(({ participantId, name, color, position, isAway }) => (
        <div
          key={participantId}
          className={`e-cursor is-${color}${isAway ? ' is-away' : ''}`}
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
      ))}
    </div>
  );
}
