import type { PeerCursor } from '../../client/types';
import type { CursorPosition, Participant, ParticipantColor } from '../../types';
import { AWAY_SUFFIX } from './constants';

/** A cursor of another participant with what its label and its color need. */
export interface ShownCursor {
  /** Identifier of the participant. */
  participantId: string;
  /** Text of the label: the first name, followed by « · inactif » while the cursor is away. */
  label: string;
  /** Color of the participant. */
  color: ParticipantColor;
  /** Where the pointer is, in fractions of the calculator. */
  position: CursorPosition;
  /** Whether the cursor stays still (`is-away`). */
  isAway: boolean;
}

/** Parameters of {@link toShownCursors}. */
export interface ToShownCursorsParams {
  /** The cursors of the others, as the client of the session gives them. */
  cursors: readonly PeerCursor[];
  /** The participants, whose first names and colors the cursors take. */
  participants: readonly Participant[];
}

/**
 * Gives the cursors of the others as the page draws them, each with the first name and the color
 * of its participant, « Sarah · inactif » while it stays still.
 *
 * @returns The cursors, in their order, without those of participants the page does not know.
 * @example
 * toShownCursors({ cursors: [{ participantId: 'sarah', position, isAway: true }], participants });
 * // [{ participantId: 'sarah', label: 'Sarah · inactif', color: 'peer-1', position,
 * //    isAway: true }]
 */
export const toShownCursors = ({ cursors, participants }: ToShownCursorsParams): ShownCursor[] =>
  cursors.flatMap(({ participantId, position, isAway }) => {
    const participant = participants.find(({ id }) => id === participantId);

    if (!participant) {
      return [];
    }

    const label = isAway ? `${participant.name}${AWAY_SUFFIX}` : participant.name;

    return [{ participantId, label, color: participant.color, position, isAway }];
  });
