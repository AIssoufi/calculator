import type { Participant } from '../types';

/** Parameters of {@link findDeparted}. */
export interface FindDepartedParams {
  /** The participants before the change. */
  before: readonly Participant[];
  /** The participants after it. */
  after: readonly Participant[];
  /** Identifiers of participants whose departure the page already told, such as a removed guest. */
  ignoredIds?: ReadonlySet<string>;
}

/**
 * Finds the participants who left the session between two lists of its participants: a guest who
 * left on purpose, or whose seat was given up 60 s after their connection dropped.
 *
 * @returns The participants of `before` missing from `after`, in their order, but those ignored.
 * @example
 * findDeparted({ before: [adam, sarah], after: [adam] }); // [sarah]
 */
export const findDeparted = ({
  before,
  after,
  ignoredIds = new Set()
}: FindDepartedParams): Participant[] => {
  const remainingIds = new Set(after.map(participant => participant.id));
  const hasLeft = (participant: Participant) =>
    !remainingIds.has(participant.id) && !ignoredIds.has(participant.id);

  return before.filter(hasLeft);
};

/**
 * Gives the toast of a participant who left the session (design system README, « Un participant
 * part »).
 *
 * @param name - First name of the participant.
 * @returns « Sarah a quitté la session ».
 */
export const getDepartureToast = (name: string): string => `${name} a quitté la session`;

/**
 * Gives the toast of a guest the host removed, in words that agree with any first name (écart
 * #280).
 *
 * @param name - First name of the guest.
 * @returns « Vous avez retiré Sarah de la session ».
 */
export const getRemovalToast = (name: string): string => `Vous avez retiré ${name} de la session`;

/**
 * Gives the identifiers of the participants whose browser is connected to the session, those whose
 * seat waits for them left out: only they move a cursor.
 *
 * @param participants - The participants, as the session gives them.
 * @returns A new set, empty for an empty list.
 * @example findConnectedIds([adam, { ...sarah, isConnected: false }]); // Set { 'host-adam' }
 */
export const findConnectedIds = (participants: readonly Participant[]): Set<string> =>
  new Set(
    participants.filter(participant => participant.isConnected).map(participant => participant.id)
  );
