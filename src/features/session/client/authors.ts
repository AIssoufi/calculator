import type { Participant } from '../types';
import { getInitial } from '../utils';
import type { FoundAuthor } from './types';

/** Parameters of {@link findAuthor}. */
interface FindAuthorParams {
  /** The participants of the session, as it last sent them. */
  participants: readonly Participant[];
  /** Identifier of the participant who pressed `=`, or `null` before the session gave one. */
  participantId: string | null;
  /** Identifier of the participant of this browser, or `null` before the welcome. */
  you: string | null;
}

/**
 * Finds who pressed `=` among the participants of a session: the author that the history keeps
 * with the calculation, their initial, their color and whether it was this browser, and their first
 * name, which only the screen shows (écart #269).
 *
 * @param params - The participants, the one who pressed `=` and the one of this browser.
 * @returns The author and their first name, or `null` for an identifier that no participant has.
 * @example
 * findAuthor({ participants: [adam, karim], participantId: adam.id, you: karim.id });
 * // { author: { initial: 'A', color: 'ink', isSelf: false }, name: 'Adam' }
 */
export const findAuthor = ({
  participants,
  participantId,
  you
}: FindAuthorParams): FoundAuthor | null => {
  const participant = participants.find(({ id }) => id === participantId);

  if (participant === undefined) {
    return null;
  }

  const { name, color } = participant;

  return { author: { initial: getInitial(name), color, isSelf: participant.id === you }, name };
};
