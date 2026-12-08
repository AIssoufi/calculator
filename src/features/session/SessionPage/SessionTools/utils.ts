import type { Participant } from '../../types';
import { YOU_IN_LIST } from './constants';

/** Parameters of {@link listYouLast} and {@link getPresenceLabel}. */
export interface PresenceParams {
  /** The participants, in order of arrival. */
  participants: readonly Participant[];
  /** Identifier of the participant of this browser, or `null` when the page does not know it. */
  you: string | null;
}

/**
 * Orders the avatars of the header: the others in order of arrival, this browser last
 * (`Presence` guideline).
 *
 * @returns A new list.
 */
export const listYouLast = ({ participants, you }: PresenceParams): Participant[] => [
  ...participants.filter(participant => participant.id !== you),
  ...participants.filter(participant => participant.id === you)
];

/**
 * Names the avatars of the header for assistive technologies, as the Collab mockup does.
 *
 * @returns « Participants : Sarah, vous », or « Participants : » alone without a participant.
 */
export const getPresenceLabel = ({ participants, you }: PresenceParams): string => {
  const names = listYouLast({ participants, you }).map(participant =>
    participant.id === you ? YOU_IN_LIST : participant.name
  );

  return `Participants : ${names.join(', ')}`.trimEnd();
};
