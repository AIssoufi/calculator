import { useSyncExternalStore } from 'react';

import type { PeerCursor, SessionController } from '../../client/types';
import type { Participant } from '../../types';
import { RemoteCursor } from './RemoteCursor';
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
 * (`Presence` guideline, Collab mockup), each a `RemoteCursor` placed in fractions of the body so
 * that screens of different sizes agree, its moves smoothed over `dur-cursor`, grey once it stays
 * still for `dur-away`. The layer is hidden from screen readers, which never hear the others move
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
        <RemoteCursor
          key={participantId}
          name={name}
          color={color}
          position={position}
          isAway={isAway}
        />
      ))}
    </div>
  );
}
