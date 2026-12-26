import { Avatar } from '../../../../components/Avatar';
import type { Participant } from '../../types';
import { SELF_LABEL } from './constants';
import './KeyAuthor.css';

/** Props of {@link KeyAuthor}. */
interface KeyAuthorProps {
  /** The participants of the session. None by default. */
  participants?: readonly Participant[];
  /** Identifier of the participant of this browser. @default null */
  you?: string | null;
  /** Identifier of the participant who pressed the last key, or `null` before any. @default null */
  participantId?: string | null;
}

/**
 * Renders who pressed the last key of a shared session, in the top left corner of the screen
 * (Collab and CollabMobile mockups): their avatar and their first name in their color, or the
 * outlined avatar and « Vous » for the person of this browser. Screen readers never hear it, as
 * they never hear the keys of the others. Renders nothing before the first key, or once that
 * participant left the session.
 */
export function KeyAuthor({ participants = [], you = null, participantId = null }: KeyAuthorProps) {
  const author = participants.find(participant => participant.id === participantId);

  if (!author) {
    return null;
  }

  const isSelf = author.id === you;
  const colorClass = isSelf ? 'is-self' : `is-${author.color}`;

  return (
    <div className={`key-author ${colorClass}`} aria-hidden="true">
      <Avatar name={author.name} color={author.color} size="sm" isSelf={isSelf} />
      <span className="key-author__name">{isSelf ? SELF_LABEL : author.name}</span>
    </div>
  );
}
