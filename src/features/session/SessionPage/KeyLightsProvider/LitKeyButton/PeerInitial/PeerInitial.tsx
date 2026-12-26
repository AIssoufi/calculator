import type { ParticipantColor } from '../../../../types';
import { PEER_INITIAL_CLASS } from '../constants';

/** Props of {@link PeerInitial}. */
interface PeerInitialProps {
  /** Initial of the participant; `null` or an empty text renders nothing. @default null */
  initial?: string | null;
  /** Color of the participant: white for the host. @default 'ink' */
  color?: ParticipantColor;
}

/**
 * Renders the initial of another participant on the corner of the key they pressed, where no cursor
 * names them, as on a phone (`Presence` guideline, CollabMobile mockup). It is hidden from screen
 * readers, which never hear the keys of the others, so the name of the key stays its label. It
 * takes the look of a small `Avatar` by its classes, since it holds an initial rather than a name
 * and adds its own place on the key. Must be rendered inside a `Key`.
 */
export function PeerInitial({ initial = null, color = 'ink' }: PeerInitialProps) {
  if (!initial) {
    return null;
  }

  return (
    <span className={`e-avatar e-avatar--sm is-${color} ${PEER_INITIAL_CLASS}`} aria-hidden="true">
      {initial}
    </span>
  );
}
