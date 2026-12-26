import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createKeyLightBoard } from './keyLightBoard';
import type { KeyLight } from './types';

/** How long a key stays lit in these tests, as `--dur-release`. */
const LIGHT_MS = 260;

/** The lights of two participants. */
const SARAH: KeyLight = { type: 'peer', color: 'peer-1', initial: 'S' };
const KARIM: KeyLight = { type: 'peer', color: 'peer-2', initial: 'K' };

/** Creates a board, and counts the changes it tells. */
const setUp = () => {
  const board = createKeyLightBoard();
  const onChange = vi.fn();
  const unsubscribe = board.subscribe(onChange);

  return { board, onChange, unsubscribe };
};

describe('createKeyLightBoard', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts with every key out', () => {
    expect(setUp().board.getLights()).toEqual({});
  });

  it('lights a key for its whole duration, then puts it out', () => {
    const { board, onChange } = setUp();

    board.light({ key: 'operator-+', light: SARAH, durationMs: LIGHT_MS });
    expect(board.getLights()).toEqual({ 'operator-+': SARAH });

    vi.advanceTimersByTime(LIGHT_MS - 1);
    expect(board.getLights()).toEqual({ 'operator-+': SARAH });

    vi.advanceTimersByTime(1);
    expect(board.getLights()).toEqual({});
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('gives the last press of a key its whole duration, whoever pressed before', () => {
    const { board } = setUp();

    board.light({ key: 'digit-7', light: SARAH, durationMs: LIGHT_MS });
    vi.advanceTimersByTime(150);
    board.light({ key: 'digit-7', light: KARIM, durationMs: LIGHT_MS });
    expect(board.getLights()).toEqual({ 'digit-7': KARIM });

    vi.advanceTimersByTime(LIGHT_MS - 1);
    expect(board.getLights()).toEqual({ 'digit-7': KARIM });

    vi.advanceTimersByTime(1);
    expect(board.getLights()).toEqual({});
  });

  it('starts again for the same participant who presses twice', () => {
    const { board } = setUp();

    board.light({ key: 'digit-7', light: SARAH, durationMs: LIGHT_MS });
    vi.advanceTimersByTime(LIGHT_MS - 1);
    board.light({ key: 'digit-7', light: SARAH, durationMs: LIGHT_MS });
    vi.advanceTimersByTime(LIGHT_MS - 1);

    expect(board.getLights()).toEqual({ 'digit-7': SARAH });
  });

  it('lights several keys at once, each for its own time', () => {
    const { board } = setUp();

    board.light({ key: 'digit-4', light: SARAH, durationMs: LIGHT_MS });
    vi.advanceTimersByTime(100);
    board.light({ key: 'digit-8', light: { type: 'refused' }, durationMs: LIGHT_MS });
    expect(board.getLights()).toEqual({ 'digit-4': SARAH, 'digit-8': { type: 'refused' } });

    vi.advanceTimersByTime(LIGHT_MS - 100);
    expect(board.getLights()).toEqual({ 'digit-8': { type: 'refused' } });
  });

  it('gives the same object until a light changes', () => {
    const { board } = setUp();

    board.light({ key: 'digit-4', light: SARAH, durationMs: LIGHT_MS });

    const lights = board.getLights();

    vi.advanceTimersByTime(LIGHT_MS - 1);
    expect(board.getLights()).toBe(lights);
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    'lights nothing for the duration %d, rather than a key that never goes out',
    durationMs => {
      const { board, onChange } = setUp();

      board.light({ key: 'digit-4', light: SARAH, durationMs });

      expect(board.getLights()).toEqual({});
      expect(onChange).not.toHaveBeenCalled();
      expect(vi.getTimerCount()).toBe(0);
    }
  );

  it('puts every key out at once, and leaves no timer', () => {
    const { board, onChange } = setUp();

    board.light({ key: 'digit-4', light: SARAH, durationMs: LIGHT_MS });
    board.light({ key: 'digit-8', light: KARIM, durationMs: LIGHT_MS });
    onChange.mockClear();
    board.clear();

    expect(board.getLights()).toEqual({});
    expect(onChange).toHaveBeenCalledOnce();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('tells nothing when it puts out keys that are all out', () => {
    const { board, onChange } = setUp();

    board.clear();

    expect(onChange).not.toHaveBeenCalled();
  });

  it('stops telling a listener that left', () => {
    const { board, onChange, unsubscribe } = setUp();

    unsubscribe();
    board.light({ key: 'digit-4', light: SARAH, durationMs: LIGHT_MS });

    expect(onChange).not.toHaveBeenCalled();
  });
});
