import { act, renderHook } from '@testing-library/react';

import { stubMatchMedia } from '../../features/effects/testUtils';
import { useMediaQuery } from './useMediaQuery';

describe('useMediaQuery', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('tells whether the query matches, and follows its changes', () => {
    const query = stubMatchMedia(true);
    const { result } = renderHook(() => useMediaQuery('(width > 960px)'));

    expect(result.current).toBe(true);

    act(() => query.change(false));

    expect(result.current).toBe(false);
  });

  it('stops listening once unmounted', () => {
    const query = stubMatchMedia(false);
    const { unmount } = renderHook(() => useMediaQuery('(width > 960px)'));

    unmount();

    expect(query.listenerCount()).toBe(0);
  });

  it('never matches without matchMedia, as in jsdom', () => {
    vi.stubGlobal('matchMedia', undefined);
    const { result } = renderHook(() => useMediaQuery('(width > 960px)'));

    expect(result.current).toBe(false);
  });
});
