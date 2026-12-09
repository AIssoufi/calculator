import type { PeerCursor } from '../../client/types';
import type { CursorPosition, Participant, ParticipantColor } from '../../types';

/** A cursor of another participant with what its label and its color need. */
export interface ShownCursor {
  /** Identifier of the participant. */
  participantId: string;
  /**
   * First name of the participant, which its label cuts with « … » when it is too long, before
   * « · inactif » while the cursor is away (`Presence` guideline, decision of #353).
   */
  name: string;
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
 * of its participant, and whether it stays still.
 *
 * @returns The cursors, in their order, without those of participants the page does not know.
 * @example
 * toShownCursors({ cursors: [{ participantId: 'sarah', position, isAway: true }], participants });
 * // [{ participantId: 'sarah', name: 'Sarah', color: 'peer-1', position, isAway: true }]
 */
export const toShownCursors = ({ cursors, participants }: ToShownCursorsParams): ShownCursor[] =>
  cursors.flatMap(({ participantId, position, isAway }) => {
    const participant = participants.find(({ id }) => id === participantId);

    if (!participant) {
      return [];
    }

    return [{ participantId, name: participant.name, color: participant.color, position, isAway }];
  });
