import type { Participant } from '../../types';
import { findHostName } from '../../utils';
import { getSessionSummary } from './utils';
import './SessionSummary.css';

/** Props of {@link SessionSummary}. */
interface SessionSummaryProps {
  /** The participants, in order of arrival. None by default. */
  participants?: readonly Participant[];
  /** Identifier of the participant of this browser. @default null */
  you?: string | null;
}

/**
 * Renders the line after the pill « En direct » in the header of a session (Collab mockup): whose
 * session it is and how many participants it holds. It hides on a phone, as CollabMobile leaves it
 * out.
 */
export function SessionSummary({ participants = [], you = null }: SessionSummaryProps) {
  const isHost = participants.some(participant => participant.id === you && participant.isHost);

  return (
    <span className="session-summary">
      {getSessionSummary({
        isHost,
        hostName: findHostName(participants),
        count: participants.length
      })}
    </span>
  );
}
