import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { setSyncView, type SyncView } from '../../view';
import { useSyncView } from './useSyncView';

/** A view of a queue offline. */
const OFFLINE: SyncView = { status: 'offline', pendingIds: ['a'], hasLoaded: true };

afterEach(() => {
  setSyncView(null);
});

describe('useSyncView', () => {
  it('gives no view for a visitor', () => {
    const { result } = renderHook(() => useSyncView());

    expect(result.current).toBeNull();
  });

  it('renders again with each view, and with none once the sync stops', () => {
    const { result } = renderHook(() => useSyncView());

    act(() => {
      setSyncView(OFFLINE);
    });

    expect(result.current).toBe(OFFLINE);

    act(() => {
      setSyncView(null);
    });

    expect(result.current).toBeNull();
  });

  it('stops following the view once unmounted', () => {
    const { result, unmount } = renderHook(() => useSyncView());

    unmount();
    setSyncView(OFFLINE);

    expect(result.current).toBeNull();
  });
});
