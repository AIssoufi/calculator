import type { Participant, ParticipantColor } from './types';

/**
 * Gives the CSS variable of the color of a participant: `--ink` for the host, `--peer-1` to
 * `--peer-3` for the others (`Presence` guideline).
 *
 * @param color - The color of the participant.
 * @returns The name of the variable, with its leading `--`.
 * @example toColorProperty('peer-2'); // '--peer-2'
 */
export const toColorProperty = (color: ParticipantColor): string => `--${color}`;

/**
 * Gives the initial that an avatar shows: the first character of a name, the spaces around it left
 * out, in capitals, an accent or a character outside the basic plane included.
 *
 * @param name - The first name, as the session gives it, or the name of the signed-in user.
 * @returns One character, or an empty text for an empty name.
 * @example getInitial('élodie'); // 'É'
 */
export const getInitial = (name: string): string =>
  (Array.from(name.trim())[0] ?? '').toLocaleUpperCase('fr');

/**
 * Puts the host of a session first among its participants, as the avatars and the names of the
 * page « Rejoindre » list them; the others keep their order.
 *
 * @param participants - The participants, as the session gives them.
 * @returns A new list.
 */
export const sortHostFirst = (participants: readonly Participant[]): Participant[] => [
  ...participants.filter(participant => participant.isHost),
  ...participants.filter(participant => !participant.isHost)
];

/**
 * Gives the first name of the host among the participants of a session.
 *
 * @param participants - The participants, as the session gives them.
 * @returns The first name, or `null` when none of them is the host.
 */
export const findHostName = (participants: readonly Participant[]): string | null =>
  participants.find(participant => participant.isHost)?.name ?? null;
