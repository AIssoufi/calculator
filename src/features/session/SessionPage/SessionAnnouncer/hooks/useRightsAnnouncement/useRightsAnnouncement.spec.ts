import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  CAN_CALCULATE_ANNOUNCEMENT,
  READ_ONLY_ANNOUNCEMENT,
  REGION_SETTLE_MS
} from '../../constants';
import { useRightsAnnouncement } from './useRightsAnnouncement';

const WATCHING = { isOnline: true, isReadOnly: true };
const CALCULATING = { isOnline: true, isReadOnly: false };

describe('useRightsAnnouncement', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('waits for the region to be known before it speaks to a guest who joins to watch', () => {
    const { result } = renderHook(useRightsAnnouncement, { initialProps: WATCHING });

    expect(result.current).toEqual({ announcement: READ_ONLY_ANNOUNCEMENT, isReady: false });

    act(() => vi.advanceTimersByTime(REGION_SETTLE_MS));

    expect(result.current.isReady).toBe(true);
  });

  it('is ready at once for a guest who may calculate, with nothing to say', () => {
    const { result } = renderHook(useRightsAnnouncement, { initialProps: CALCULATING });

    expect(result.current).toEqual({ announcement: '', isReady: true });
  });

  it('follows the choice of the host in the same render', () => {
    const { result, rerender } = renderHook(useRightsAnnouncement, { initialProps: CALCULATING });

    rerender(WATCHING);
    expect(result.current).toEqual({ announcement: READ_ONLY_ANNOUNCEMENT, isReady: true });

    rerender(CALCULATING);
    expect(result.current.announcement).toBe(CAN_CALCULATE_ANNOUNCEMENT);
  });

  it('leaves no timer once unmounted', () => {
    const { unmount } = renderHook(useRightsAnnouncement, { initialProps: WATCHING });

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
