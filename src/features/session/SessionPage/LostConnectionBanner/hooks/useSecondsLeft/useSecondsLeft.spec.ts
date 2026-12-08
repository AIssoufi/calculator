import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useSecondsLeft } from './useSecondsLeft';

describe('useSecondsLeft', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: 0 });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts down each second', () => {
    const { result } = renderHook(() => useSecondsLeft({ until: 5_000 }));

    expect(result.current).toBe(5);

    act(() => vi.advanceTimersByTime(1_000));

    expect(result.current).toBe(4);

    act(() => vi.advanceTimersByTime(3_000));

    expect(result.current).toBe(1);
  });

  it('stays at 1 past the end', () => {
    const { result } = renderHook(() => useSecondsLeft({ until: 2_000 }));

    act(() => vi.advanceTimersByTime(10_000));

    expect(result.current).toBe(1);
  });

  it('reads the time from the clock it is given', () => {
    const { result } = renderHook(() => useSecondsLeft({ until: 10_000, now: () => 7_500 }));

    expect(result.current).toBe(3);
  });

  it('stops counting once unmounted', () => {
    const now = vi.fn(() => Date.now());
    const { unmount } = renderHook(() => useSecondsLeft({ until: 5_000, now }));

    unmount();
    now.mockClear();
    vi.advanceTimersByTime(3_000);

    expect(now).not.toHaveBeenCalled();
  });
});
