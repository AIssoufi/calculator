import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { CursorPosition } from '../types';
import { createCursorSender } from './cursorSender';

/** Shortest time between two points in these tests, as the session asks: 10 a second. */
const INTERVAL_MS = 100;

/** Points of the calculator. */
const CENTER = { x: 0.5, y: 0.5 };
const RIGHT = { x: 0.6, y: 0.5 };
const LOWER = { x: 0.6, y: 0.7 };

/** Creates a sender whose messages the test reads. */
const setUp = () => {
  const sent: (CursorPosition | null)[] = [];
  const sender = createCursorSender({
    send: position => sent.push(position),
    intervalMs: INTERVAL_MS
  });

  return { sent, sender };
};

describe('createCursorSender', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sends the first point at once', () => {
    const { sent, sender } = setUp();

    sender.move(CENTER);

    expect(sent).toEqual([CENTER]);
  });

  it('sends the latest point of a fast move once the interval went by, and only it', () => {
    const { sent, sender } = setUp();

    sender.move(CENTER);
    vi.advanceTimersByTime(10);
    sender.move(RIGHT);
    sender.move(LOWER);

    expect(sent).toEqual([CENTER]);

    vi.advanceTimersByTime(INTERVAL_MS - 11);

    expect(sent).toEqual([CENTER]);

    vi.advanceTimersByTime(1);

    expect(sent).toEqual([CENTER, LOWER]);
  });

  it('sends no more than 10 points a second while the pointer keeps moving', () => {
    const { sent, sender } = setUp();
    const moveCount = 200;

    for (let step = 0; step < moveCount; step += 1) {
      sender.move({ x: step / moveCount, y: 0.5 });
      vi.advanceTimersByTime(5);
    }

    vi.advanceTimersByTime(INTERVAL_MS);

    expect(sent).toHaveLength(11);
    expect(sent.at(-1)).toEqual({ x: (moveCount - 1) / moveCount, y: 0.5 });
  });

  it('sends a point at once when the interval went by since the last one', () => {
    const { sent, sender } = setUp();

    sender.move(CENTER);
    vi.advanceTimersByTime(INTERVAL_MS);
    sender.move(RIGHT);

    expect(sent).toEqual([CENTER, RIGHT]);
  });

  it('sends nothing for the point the session already has', () => {
    const { sent, sender } = setUp();

    sender.move(CENTER);
    vi.advanceTimersByTime(INTERVAL_MS);
    sender.move({ ...CENTER });

    expect(sent).toEqual([CENTER]);
  });

  it('sends nothing when a fast move comes back to the point sent', () => {
    const { sent, sender } = setUp();

    sender.move(CENTER);
    sender.move(RIGHT);
    sender.move(CENTER);
    vi.advanceTimersByTime(INTERVAL_MS);

    expect(sent).toEqual([CENTER]);
  });

  it('tells at once that the pointer left, and drops the point that waits', () => {
    const { sent, sender } = setUp();

    sender.move(CENTER);
    sender.move(RIGHT);
    sender.leave();
    vi.advanceTimersByTime(INTERVAL_MS);

    expect(sent).toEqual([CENTER, null]);
  });

  it('tells nothing of a departure the session already knows, or before any point', () => {
    const { sent, sender } = setUp();

    sender.leave();
    sender.move(CENTER);
    sender.leave();
    sender.leave();

    expect(sent).toEqual([CENTER, null]);
  });

  it('waits for the interval after a departure before the next point', () => {
    const { sent, sender } = setUp();

    sender.move(CENTER);
    vi.advanceTimersByTime(INTERVAL_MS);
    sender.leave();
    sender.move(RIGHT);

    expect(sent).toEqual([CENTER, null]);

    vi.advanceTimersByTime(INTERVAL_MS);

    expect(sent).toEqual([CENTER, null, RIGHT]);
  });

  it('forgets what was sent on reset, so the same point goes to a new connection at once', () => {
    const { sent, sender } = setUp();

    sender.move(CENTER);
    sender.move(RIGHT);
    sender.reset();
    vi.advanceTimersByTime(INTERVAL_MS);

    expect(sent).toEqual([CENTER]);

    sender.move(CENTER);

    expect(sent).toEqual([CENTER, CENTER]);
  });

  it('tells nothing of a departure after a reset, as a new connection knows no cursor', () => {
    const { sent, sender } = setUp();

    sender.move(CENTER);
    sender.reset();
    sender.leave();

    expect(sent).toEqual([CENTER]);
  });
});
