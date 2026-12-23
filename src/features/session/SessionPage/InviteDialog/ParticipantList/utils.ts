import { MAX_PARTICIPANTS } from '../../../constants';
import type { GuestRole, Participant } from '../../../types';
import { GUEST_ROLE_LABELS, HOST_ROLE_LABEL } from './constants';

/**
 * Gives the caption of the list of the participants (Invite mockup), which the style writes in
 * capitals.
 *
 * @param count - How many participants the session holds, this browser included.
 * @returns « Participants · 2 sur 4 ».
 */
export const getParticipantsCaption = (count: number): string =>
  `Participants · ${count} sur ${MAX_PARTICIPANTS}`;

/**
 * Gives the line of the free seats, in the singular for a single one, and none once the session is
 * full (écart #282).
 *
 * @param count - How many seats are free.
 * @returns « 1 place libre », « 3 places libres », or an empty text when no seat is free.
 */
export const getFreeSeatsText = (count: number): string => {
  const hasFreeSeat = count > 0;

  if (!hasFreeSeat) {
    return '';
  }

  return count === 1 ? '1 place libre' : `${count} places libres`;
};

/** Parameters of {@link getRoleText}. */
export interface GetRoleTextParams {
  /** The participant. */
  participant: Pick<Participant, 'isHost'>;
  /** What the guests may do. */
  guestRole: GuestRole;
}

/**
 * Gives the role of a participant in the list: « Hôte », or for a guest « Peut calculer » or « Peut
 * regarder », as the host chose it for all the guests.
 *
 * @returns The role.
 */
export const getRoleText = ({ participant, guestRole }: GetRoleTextParams): string =>
  participant.isHost
    ? HOST_ROLE_LABEL
    : (GUEST_ROLE_LABELS[guestRole] ?? GUEST_ROLE_LABELS.calculate);

/** Parameters of {@link listYouFirst}. */
export interface ListYouFirstParams {
  /** The participants, in order of arrival. */
  participants: readonly Participant[];
  /** Identifier of the participant of this browser, or `null` when the page does not know it. */
  you: string | null;
}

/**
 * Orders the participants as the list of Inviter shows them: « Vous » first, then the others in
 * order of arrival, the host first among them.
 *
 * @returns A new list.
 */
export const listYouFirst = ({ participants, you }: ListYouFirstParams): Participant[] => [
  ...participants.filter(participant => participant.id === you),
  ...participants.filter(participant => participant.id !== you)
];

/** Parameters of {@link pickFocusAfterRemoval}. */
export interface PickFocusAfterRemovalParams {
  /** How many « Retirer » the list holds once the guest is gone. */
  count: number;
  /** Position of the « Retirer » that was pressed, among those of the list before the removal. */
  removedIndex: number;
}

/**
 * Picks the « Retirer » that takes the focus once a guest is removed: the one that takes the place
 * of the removed one, or the last one when the removed one was last.
 *
 * @returns Its position, or `null` when no « Retirer » is left, and the caption takes the focus.
 * @example
 * pickFocusAfterRemoval({ count: 2, removedIndex: 2 }); // 1
 */
export const pickFocusAfterRemoval = ({
  count,
  removedIndex
}: PickFocusAfterRemovalParams): number | null => {
  const hasNoButton = !Number.isInteger(count) || count <= 0;

  if (hasNoButton) {
    return null;
  }

  const index = Number.isInteger(removedIndex) ? removedIndex : 0;

  return Math.min(Math.max(index, 0), count - 1);
};
