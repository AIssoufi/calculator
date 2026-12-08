import type { CursorPosition } from '../types';

/** Parameters of {@link createCursorSender}. */
export interface CreateCursorSenderParams {
  /** Sends where the pointer is to the session, or `null` once it left the calculator. */
  send: (position: CursorPosition | null) => void;
  /** Shortest time between two points sent, in milliseconds, `CURSOR_SEND_INTERVAL_MS`. */
  intervalMs: number;
  /** Gives the time, in milliseconds. @default Date.now */
  now?: () => number;
}

/** What a page tells the session of its pointer, no more often than the session allows. */
export interface CursorSender {
  /**
   * Sends a point of the calculator at once, or once the interval since the last one went by, the
   * latest point winning; sends nothing for the point the session already has.
   */
  move: (position: CursorPosition) => void;
  /**
   * Tells the session at once that the pointer left the calculator, or that the tab is hidden, and
   * drops a point that waits; sends nothing when the session already knows.
   */
  leave: () => void;
  /**
   * Drops a point that waits and forgets what was sent, as for a new connection, whose session
   * knows no cursor of this browser yet.
   */
  reset: () => void;
}

/** Tells whether two points of the calculator are the same, `null` for no point. */
const isSamePoint = (first: CursorPosition | null, second: CursorPosition | null): boolean => {
  if (first === null || second === null) {
    return first === second;
  }

  return first.x === second.x && first.y === second.y;
};

/**
 * Creates what sends the cursor of this browser to its session (decision 0016): at most one point
 * every `intervalMs` while the pointer moves, the last point sent once the interval allows, and
 * the departure of the pointer at once.
 *
 * @returns The sender, which waits for its first point.
 * @example
 * const sender = createCursorSender({ send, intervalMs: 100 });
 * sender.move({ x: 0.5, y: 0.5 }); // sent at once
 * sender.move({ x: 0.6, y: 0.5 }); // sent 100 ms after the first one
 */
export const createCursorSender = ({
  send,
  intervalMs,
  now = Date.now
}: CreateCursorSenderParams): CursorSender => {
  let lastSent: CursorPosition | null = null;
  let lastSentAt = Number.NEGATIVE_INFINITY;
  let waiting: CursorPosition | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const sendNow = (position: CursorPosition | null) => {
    lastSent = position;
    lastSentAt = now();
    send(position);
  };

  const dropWaiting = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }

    waiting = null;
  };

  const sendWaiting = () => {
    const position = waiting;

    timer = null;
    waiting = null;

    if (position !== null && !isSamePoint(position, lastSent)) {
      sendNow(position);
    }
  };

  return {
    move: position => {
      const isKnown = timer === null && isSamePoint(position, lastSent);

      if (isKnown) {
        return;
      }

      const waitMs = lastSentAt + intervalMs - now();

      if (timer === null && waitMs <= 0) {
        sendNow(position);

        return;
      }

      waiting = position;
      timer ??= setTimeout(sendWaiting, waitMs);
    },
    leave: () => {
      dropWaiting();

      if (lastSent !== null) {
        sendNow(null);
      }
    },
    reset: () => {
      dropWaiting();
      lastSent = null;
      lastSentAt = Number.NEGATIVE_INFINITY;
    }
  };
};
