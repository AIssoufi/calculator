import type { Participant } from '../../types';
import { KeyAuthor } from '../KeyAuthor';
import { READ_ONLY_LABEL } from './constants';
import './ScreenCorner.css';

/** Props of {@link ScreenCorner}. */
interface ScreenCornerProps {
  /** Whether this browser may only watch the session, which the pill says. @default false */
  isReadOnly?: boolean;
  /** The participants of the session. None by default. */
  participants?: readonly Participant[];
  /** Identifier of the participant of this browser. @default null */
  you?: string | null;
  /** Identifier of the participant who pressed the last key, or `null` before any. @default null */
  lastKeyBy?: string | null;
}

/**
 * Renders the top left corner of the screen of a shared session: who pressed the last key, after
 * the pill « Lecture seule » for a guest who may only watch (#419, NetworkStates mockup). Where the
 * expression shares their line, the avatar stays without its name, and the expression keeps the
 * width they leave. The pill is plain text, read where it stands: `SessionAnnouncer` says the
 * change.
 */
export function ScreenCorner({
  isReadOnly = false,
  participants,
  you,
  lastKeyBy
}: ScreenCornerProps) {
  const keyAuthor = <KeyAuthor participants={participants} you={you} participantId={lastKeyBy} />;

  if (!isReadOnly) {
    return keyAuthor;
  }

  return (
    <div className="read-only-corner">
      <span className="e-pill">{READ_ONLY_LABEL}</span>
      {keyAuthor}
    </div>
  );
}
