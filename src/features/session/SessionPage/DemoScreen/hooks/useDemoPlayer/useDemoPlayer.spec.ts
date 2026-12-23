import { act, renderHook } from '@testing-library/react';
import { vi } from 'vitest';

import { useDemoPlayer } from './useDemoPlayer';

/** Longer than any moment. */
const LONG_TIME_MS = 60_000;

/** Lets some time go by, with the renders it brings. */
const wait = (durationMs: number) => {
  act(() => {
    vi.advanceTimersByTime(durationMs);
  });
};

describe('useDemoPlayer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts at the first moment, which plays nothing and never goes on by itself', () => {
    const { result } = renderHook(() => useDemoPlayer());

    wait(LONG_TIME_MS);

    expect(result.current.position).toEqual({ momentIndex: 0, step: 0 });
  });

  it('presses the first key after 700 ms and its travel, then one every 660 ms', () => {
    const { result } = renderHook(() => useDemoPlayer());

    act(() => result.current.goNext());
    wait(699);
    expect(result.current.position).toEqual({ momentIndex: 1, step: 0 });
    wait(1);
    expect(result.current.position.step).toBe(1);
    wait(360);
    expect(result.current.position.step).toBe(2);
    wait(300);
    expect(result.current.position.step).toBe(3);
    wait(360);
    expect(result.current.position.step).toBe(4);
  });

  it('stops at the end of a moment until the visitor goes on', () => {
    const { result } = renderHook(() => useDemoPlayer());

    act(() => result.current.goNext());
    Array.from({ length: 20 }).forEach(() => wait(700));

    expect(result.current.position).toEqual({ momentIndex: 1, step: 12 });
  });

  it('leaves a moment that still plays for the next one, without its late keys', () => {
    const { result } = renderHook(() => useDemoPlayer());

    act(() => result.current.goNext());
    wait(700);
    act(() => result.current.goNext());
    expect(result.current.position).toEqual({ momentIndex: 2, step: 0 });
    wait(360);
    expect(result.current.position).toEqual({ momentIndex: 2, step: 0 });
  });

  it('goes back to the first moment after the last one', () => {
    const { result } = renderHook(() => useDemoPlayer());

    Array.from({ length: 4 }).forEach(() => act(() => result.current.goNext()));

    expect(result.current.position).toEqual({ momentIndex: 0, step: 0 });
  });

  it('shows the final state of each moment at once when nothing may move', () => {
    const { result } = renderHook(() => useDemoPlayer({ isCalm: true }));

    act(() => result.current.goNext());
    expect(result.current.position).toEqual({ momentIndex: 1, step: 12 });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('jumps to the final state when the motion is cut in the middle of a moment', () => {
    const { result, rerender } = renderHook(
      ({ isCalm }: { isCalm: boolean }) => useDemoPlayer({ isCalm }),
      { initialProps: { isCalm: false } }
    );

    act(() => result.current.goNext());
    wait(700);
    rerender({ isCalm: true });

    expect(result.current.position).toEqual({ momentIndex: 1, step: 12 });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('leaves no timer behind once unmounted', () => {
    const { result, unmount } = renderHook(() => useDemoPlayer());

    act(() => result.current.goNext());
    expect(vi.getTimerCount()).toBe(1);
    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
