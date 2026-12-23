import { useId, useLayoutEffect, useRef } from 'react';

import { Avatar } from '../../../../../components/Avatar';
import { Icon } from '../../../../../components/Icon';
import { MAX_PARTICIPANTS } from '../../../constants';
import { USER_PLUS_ICON_SYMBOL } from '../../../InviteButton/constants';
import type { GuestRole, Participant } from '../../../types';
import { REMOVE_LABEL, YOU_LABEL } from './constants';
import { REMOVE_BUTTON_SELECTOR } from './constants';
import {
  getFreeSeatsText,
  getParticipantsCaption,
  getRoleText,
  listYouFirst,
  pickFocusAfterRemoval
} from './utils';
import './ParticipantList.css';

/** Props of {@link ParticipantList}. */
interface ParticipantListProps {
  /** The participants, in order of arrival. None by default. */
  participants?: readonly Participant[];
  /** Identifier of the participant of this browser, shown as « Vous ». @default null */
  you?: string | null;
  /**
   * First name whose initial the avatar of this browser shows, such as the one the host is typing;
   * by default, the first name the session knows.
   */
  ownName?: string;
  /** What the guests may do, which each guest's row says. @default 'calculate' */
  guestRole?: GuestRole;
  /** Whether each guest has « Retirer », which only the host sees. @default false */
  canRemove?: boolean;
  /** Whether « Retirer » does nothing for now, as while the connection is lost. @default false */
  isRemoveDisabled?: boolean;
  /** Removes a guest. */
  onRemove?: (participant: Participant) => void;
}

/**
 * Renders the participants of Inviter (Invite mockup): the caption « Participants · 2 sur 4 », a
 * row per participant with their avatar, their first name, « Vous » for this browser, first, and
 * their role, « Retirer » on each guest for the host, then the free seats in the plural, when any.
 * Once a guest is removed, the focus goes to the « Retirer » that takes the place of theirs, or to
 * the caption when none is left.
 */
export function ParticipantList({
  participants = [],
  you = null,
  ownName,
  guestRole = 'calculate',
  canRemove = false,
  isRemoveDisabled = false,
  onRemove
}: ParticipantListProps) {
  const captionId = useId();
  const sectionRef = useRef<HTMLElement>(null);
  const captionRef = useRef<HTMLHeadingElement>(null);
  const removedIndexRef = useRef<number | null>(null);
  const freeSeats = getFreeSeatsText(MAX_PARTICIPANTS - participants.length);
  const shown = listYouFirst({ participants, you });
  const removableIds = canRemove
    ? shown.filter(participant => !participant.isHost && participant.id !== you).map(({ id }) => id)
    : [];

  useLayoutEffect(() => {
    const removedIndex = removedIndexRef.current;

    if (removedIndex === null) {
      return;
    }

    removedIndexRef.current = null;

    const buttons = sectionRef.current?.querySelectorAll<HTMLElement>(REMOVE_BUTTON_SELECTOR) ?? [];
    const nextIndex = pickFocusAfterRemoval({ count: buttons.length, removedIndex });

    (nextIndex === null ? captionRef.current : buttons[nextIndex])?.focus();
  }, [participants]);

  const remove = ({ participant, index }: { participant: Participant; index: number }) => {
    if (isRemoveDisabled) {
      return;
    }

    removedIndexRef.current = index;
    onRemove?.(participant);
  };

  return (
    <section ref={sectionRef} className="participant-list" aria-labelledby={captionId}>
      <h3
        ref={captionRef}
        id={captionId}
        className="e-caption participant-list__caption"
        tabIndex={-1}
      >
        {getParticipantsCaption(participants.length)}
      </h3>
      <ul className="participant-list__rows">
        {shown.map(participant => {
          const isYou = participant.id === you;
          const hasRemove = canRemove && !participant.isHost && !isYou;
          const removeIndex = removableIds.indexOf(participant.id);

          return (
            <li key={participant.id} className="participant-list__row">
              <span className="participant-list__avatar" aria-hidden="true">
                <Avatar
                  name={isYou ? (ownName ?? participant.name) : participant.name}
                  color={participant.color}
                  isSelf={isYou}
                />
              </span>
              <span className="participant-list__name">{isYou ? YOU_LABEL : participant.name}</span>
              <span className="participant-list__role">
                {getRoleText({ participant, guestRole })}
              </span>
              {hasRemove && (
                <button
                  type="button"
                  className="e-chip participant-list__remove"
                  aria-label={`${REMOVE_LABEL} ${participant.name}`}
                  aria-disabled={isRemoveDisabled || undefined}
                  onClick={() => remove({ participant, index: removeIndex })}
                >
                  {REMOVE_LABEL}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {freeSeats && (
        <p className="participant-list__free">
          <span className="participant-list__seat">
            <Icon symbol={USER_PLUS_ICON_SYMBOL} />
          </span>
          {freeSeats}
        </p>
      )}
    </section>
  );
}
