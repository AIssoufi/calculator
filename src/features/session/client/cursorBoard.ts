import type { CursorPosition } from '../types';
import type { PeerCursor } from './types';

/** Parameters of {@link CursorBoard.move}. */
export interface MoveCursorParams {
  /** Identifier of the participant. */
  participantId: string;
  /** Where their pointer is, or `null` once it left the calculator or their tab is hidden. */
  position: CursorPosition | null;
}

/** Parameters of {@link createCursorBoard}. */
export interface CreateCursorBoardParams {
  /**
   * Time without a move after which a cursor shows as away, in milliseconds, the `dur-away` token.
   * A delay that is not a positive number, such as a token the page could not read, never shows a
   * cursor as away, rather than greying each one as soon as it moves.
   */
  awayDelayMs: number;
}

/**
 * Tells whether a delay can show a cursor as away: a positive number of milliseconds.
 *
 * @param delayMs - The delay, which may come from a token the page could not read.
 * @returns `false` for 0, a negative number, `NaN` or an infinite delay.
 */
const isUsableAwayDelay = (delayMs: number): boolean => Number.isFinite(delayMs) && delayMs > 0;

/** The cursors of the other participants of a session, which the page draws. */
export interface CursorBoard {
  /** Moves the cursor of a participant, who is active again; `null` takes their cursor off. */
  move: (params: MoveCursorParams) => void;
  /** Takes off the cursors of every participant but the given ones, such as those who left. */
  keepOnly: (participantIds: ReadonlySet<string>) => void;
  /** Takes every cursor off, such as when the connection drops. */
  clear: () => void;
  /** Tells whether a participant has a cursor over the calculator. */
  has: (participantId: string) => boolean;
  /** Gives the cursors, in the order they came; the same array until one changes. */
  getCursors: () => readonly PeerCursor[];
  /** Calls a function at each change of the cursors; returns the way to stop. */
  subscribe: (listener: () => void) => () => void;
}

/** No cursor, the same array each time. */
const NO_CURSORS: readonly PeerCursor[] = [];

/**
 * Creates the board of the cursors of the others in a session (`Presence` guideline): each one
 * where its participant last moved it, away once it stays still for `awayDelayMs`, and gone once
 * it leaves the calculator, its participant leaves, or the board is cleared.
 *
 * @returns The board, empty.
 */
export const createCursorBoard = ({ awayDelayMs }: CreateCursorBoardParams): CursorBoard => {
  const canGoAway = isUsableAwayDelay(awayDelayMs);
  const cursors = new Map<string, PeerCursor>();
  const awayTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const listeners = new Set<() => void>();
  let snapshot: readonly PeerCursor[] = NO_CURSORS;

  const publish = () => {
    snapshot = cursors.size === 0 ? NO_CURSORS : [...cursors.values()];

    for (const listener of listeners) {
      listener();
    }
  };

  const stopAwayTimer = (participantId: string) => {
    const timer = awayTimers.get(participantId);

    if (timer !== undefined) {
      clearTimeout(timer);
      awayTimers.delete(participantId);
    }
  };

  const markAway = (participantId: string) => {
    const cursor = cursors.get(participantId);

    awayTimers.delete(participantId);

    if (cursor) {
      cursors.set(participantId, { ...cursor, isAway: true });
      publish();
    }
  };

  const remove = (participantId: string): boolean => {
    stopAwayTimer(participantId);

    return cursors.delete(participantId);
  };

  return {
    move: ({ participantId, position }) => {
      if (position === null) {
        if (remove(participantId)) {
          publish();
        }

        return;
      }

      stopAwayTimer(participantId);
      cursors.set(participantId, { participantId, position, isAway: false });

      if (canGoAway) {
        awayTimers.set(
          participantId,
          setTimeout(() => markAway(participantId), awayDelayMs)
        );
      }

      publish();
    },
    keepOnly: participantIds => {
      const leftIds = [...cursors.keys()].filter(id => !participantIds.has(id));

      for (const id of leftIds) {
        remove(id);
      }

      if (leftIds.length > 0) {
        publish();
      }
    },
    clear: () => {
      if (cursors.size === 0) {
        return;
      }

      for (const id of [...cursors.keys()]) {
        remove(id);
      }

      publish();
    },
    has: participantId => cursors.has(participantId),
    getCursors: () => snapshot,
    subscribe: listener => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    }
  };
};
