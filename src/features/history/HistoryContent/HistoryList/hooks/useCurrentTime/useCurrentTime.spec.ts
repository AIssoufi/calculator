import { act, renderHook } from '@testing-library/react';

import { useCurrentTime } from './useCurrentTime';

describe('useCurrentTime', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(new Date(2026, 11, 7, 23, 59));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('gives the time when the component mounts', () => {
    const { result } = renderHook(() => useCurrentTime());

    expect(result.current).toBe(new Date(2026, 11, 7, 23, 59).getTime());
  });

  it('gives the new time at midnight, and not before', () => {
    const { result } = renderHook(() => useCurrentTime());

    act(() => vi.advanceTimersByTime(59_999));

    expect(result.current).toBe(new Date(2026, 11, 7, 23, 59).getTime());

    act(() => vi.advanceTimersByTime(1));

    expect(result.current).toBe(new Date(2026, 11, 8).getTime());
  });

  it('stops waiting for midnight once unmounted', () => {
    const { unmount } = renderHook(() => useCurrentTime());

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
