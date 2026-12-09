import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createCursorBoard } from './cursorBoard';

/** Time without a move before a cursor shows as away in these tests, as the design system says. */
const AWAY_DELAY_MS = 5_000;

/** Points of the calculator. */
const CENTER = { x: 0.5, y: 0.5 };
const CORNER = { x: 1, y: 1 };

/** Creates a board, and counts the changes it tells. */
const setUp = () => {
  const board = createCursorBoard({ awayDelayMs: AWAY_DELAY_MS });
  const onChange = vi.fn();

  board.subscribe(onChange);

  return { board, onChange };
};

describe('createCursorBoard', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts empty', () => {
    const { board } = setUp();

    expect(board.getCursors()).toEqual([]);
    expect(board.has('sarah')).toBe(false);
  });

  it('shows the cursor of a participant where it moved, active', () => {
    const { board, onChange } = setUp();

    board.move({ participantId: 'sarah', position: CENTER });

    expect(board.getCursors()).toEqual([
      { participantId: 'sarah', position: CENTER, isAway: false }
    ]);
    expect(board.has('sarah')).toBe(true);
    expect(onChange).toHaveBeenCalledOnce();
  });

  it('keeps one cursor per participant, in the order they came', () => {
    const { board } = setUp();

    board.move({ participantId: 'sarah', position: CENTER });
    board.move({ participantId: 'karim', position: CORNER });
    board.move({ participantId: 'sarah', position: CORNER });

    expect(board.getCursors().map(cursor => cursor.participantId)).toEqual(['sarah', 'karim']);
    expect(board.getCursors()[0]?.position).toEqual(CORNER);
  });

  it('gives the same array until a cursor changes', () => {
    const { board } = setUp();

    board.move({ participantId: 'sarah', position: CENTER });

    const first = board.getCursors();

    expect(board.getCursors()).toBe(first);

    board.move({ participantId: 'sarah', position: CORNER });

    expect(board.getCursors()).not.toBe(first);
  });

  it('shows a cursor as away once it stayed still for the delay, not a moment before', () => {
    const { board, onChange } = setUp();

    board.move({ participantId: 'sarah', position: CENTER });
    vi.advanceTimersByTime(AWAY_DELAY_MS - 1);

    expect(board.getCursors()[0]?.isAway).toBe(false);

    vi.advanceTimersByTime(1);

    expect(board.getCursors()[0]?.isAway).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('makes an away cursor active again when it moves, and counts the delay again', () => {
    const { board } = setUp();

    board.move({ participantId: 'sarah', position: CENTER });
    vi.advanceTimersByTime(AWAY_DELAY_MS);
    board.move({ participantId: 'sarah', position: CORNER });

    expect(board.getCursors()[0]?.isAway).toBe(false);

    vi.advanceTimersByTime(AWAY_DELAY_MS - 1);

    expect(board.getCursors()[0]?.isAway).toBe(false);
  });

  it('takes a cursor off when it leaves the calculator', () => {
    const { board, onChange } = setUp();

    board.move({ participantId: 'sarah', position: CENTER });
    board.move({ participantId: 'sarah', position: null });
    vi.advanceTimersByTime(AWAY_DELAY_MS);

    expect(board.getCursors()).toEqual([]);
    expect(board.has('sarah')).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('tells no change for the departure of a cursor it does not show', () => {
    const { board, onChange } = setUp();

    board.move({ participantId: 'sarah', position: null });

    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps only the cursors of the given participants', () => {
    const { board, onChange } = setUp();

    board.move({ participantId: 'sarah', position: CENTER });
    board.move({ participantId: 'karim', position: CORNER });
    onChange.mockClear();
    board.keepOnly(new Set(['karim']));

    expect(board.getCursors().map(cursor => cursor.participantId)).toEqual(['karim']);
    expect(onChange).toHaveBeenCalledOnce();

    board.keepOnly(new Set(['karim', 'adam']));

    expect(onChange).toHaveBeenCalledOnce();
  });

  it('takes every cursor off on clear, and stops their delays', () => {
    const { board, onChange } = setUp();

    board.move({ participantId: 'sarah', position: CENTER });
    board.move({ participantId: 'karim', position: CORNER });
    onChange.mockClear();
    board.clear();
    vi.advanceTimersByTime(AWAY_DELAY_MS);

    expect(board.getCursors()).toEqual([]);
    expect(onChange).toHaveBeenCalledOnce();

    board.clear();

    expect(onChange).toHaveBeenCalledOnce();
  });

  it.each([
    ['0', 0],
    ['a negative delay', -AWAY_DELAY_MS],
    ['NaN, a token the page could not read', Number.NaN],
    ['an infinite delay', Number.POSITIVE_INFINITY]
  ])('never shows a cursor as away with %s', (_, awayDelayMs) => {
    const board = createCursorBoard({ awayDelayMs });
    const onChange = vi.fn();

    board.subscribe(onChange);
    board.move({ participantId: 'sarah', position: CENTER });
    vi.advanceTimersByTime(AWAY_DELAY_MS * 10);

    expect(board.getCursors()).toEqual([
      { participantId: 'sarah', position: CENTER, isAway: false }
    ]);
    expect(onChange).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('shows a cursor as away after a delay of 1 ms, the shortest one', () => {
    const board = createCursorBoard({ awayDelayMs: 1 });

    board.move({ participantId: 'sarah', position: CENTER });
    vi.advanceTimersByTime(1);

    expect(board.getCursors()[0]?.isAway).toBe(true);
  });

  it('stops telling a listener that unsubscribed', () => {
    const board = createCursorBoard({ awayDelayMs: AWAY_DELAY_MS });
    const onChange = vi.fn();
    const unsubscribe = board.subscribe(onChange);

    unsubscribe();
    board.move({ participantId: 'sarah', position: CENTER });

    expect(onChange).not.toHaveBeenCalled();
  });
});
