import { Avatar } from '../../../../components/Avatar';
import { Icon } from '../../../../components/Icon';
import { InviteButton } from '../../InviteButton';
import type { Participant } from '../../types';
import { LEAVE_SESSION_LABEL, LOG_OUT_ICON_PATH } from '../constants';
import { INVITE_LABEL } from './constants';
import { getPresenceLabel, listYouLast } from './utils';
import './SessionTools.css';

/** Props of {@link SessionTools}. */
interface SessionToolsProps {
  /** The participants, in order of arrival. None by default. */
  participants?: readonly Participant[];
  /** Identifier of the participant of this browser. @default null */
  you?: string | null;
  /** Opens Inviter. */
  onInvite?: () => void;
  /** Leaves the session for the solo calculator. */
  onLeave?: () => void;
}

/**
 * Renders the tools of the header of a session (Collab mockup): the avatars of the participants,
 * the others first and this browser last, outlined, named together as one picture; « Inviter »;
 * and « Quitter la session ». Below bp-wide and in landscape, both buttons show their icon alone,
 * named by their label; on a phone in portrait, they leave the header for `SessionFooterTools`, as
 * the CollabMobile mockup draws it.
 */
export function SessionTools({
  participants = [],
  you = null,
  onInvite,
  onLeave
}: SessionToolsProps) {
  return (
    <>
      {participants.length > 0 && (
        <span
          className="e-presence session-tools__presence"
          role="img"
          aria-label={getPresenceLabel({ participants, you })}
        >
          {listYouLast({ participants, you }).map(participant => (
            <Avatar
              key={participant.id}
              name={participant.name}
              color={participant.color}
              isSelf={participant.id === you}
            />
          ))}
        </span>
      )}
      <InviteButton label={INVITE_LABEL} className="session-tools__wide" onClick={onInvite} />
      <button
        type="button"
        className="e-chip session-tools__leave session-tools__wide"
        onClick={() => onLeave?.()}
      >
        <Icon path={LOG_OUT_ICON_PATH} />
        <span className="session-tools__label">{LEAVE_SESSION_LABEL}</span>
      </button>
    </>
  );
}
