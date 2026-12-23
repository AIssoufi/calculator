import { act, fireEvent, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubAnimationFrames } from '../../../../../../effects/testUtils';
import type { FrameQueue } from '../../../../../../effects/testUtils';
import { placeCursor, setWindowWidth } from '../../testUtils';
import { useIsFlagLeft } from './useIsFlagLeft';

/** Renders the hook on a cursor at a place of the window. */
const renderFlag = (left = 0) => {
  const cursor = document.createElement('div');
  const place = placeCursor(cursor);
  const cursorRef = { current: cursor };

  place.left = left;

  return {
    place,
    ...renderHook(({ x }) => useIsFlagLeft({ cursorRef, x }), { initialProps: { x: 0 } })
  };
};

describe('useIsFlagLeft', () => {
  let frames: FrameQueue;

  beforeEach(() => {
    // Without a `ResizeObserver`, the hook follows the `resize` event of the window.
    vi.stubGlobal('ResizeObserver', undefined);
    frames = stubAnimationFrames();
    setWindowWidth(320);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('leaves the label on the right while its widest size holds there', () => {
    expect(renderFlag(176).result.current).toBe(false);
  });

  it('puts the label on the left once it does not', () => {
    expect(renderFlag(177).result.current).toBe(true);
  });

  it('measures again when the cursor moves, both ways', () => {
    const { place, result, rerender } = renderFlag(100);

    place.left = 274;
    rerender({ x: 0.9 });
    expect(result.current).toBe(true);

    place.left = 100;
    rerender({ x: 0.3 });
    expect(result.current).toBe(false);
  });

  it('follows a cursor that glides, and stops with it', () => {
    const { place, result, rerender } = renderFlag(100);

    place.isGliding = true;
    rerender({ x: 0.9 });
    expect(result.current).toBe(false);
    expect(frames.pending()).toBe(1);

    place.left = 200;
    act(() => frames.run(16));
    expect(result.current).toBe(true);
    expect(frames.pending()).toBe(1);

    place.left = 274;
    place.isGliding = false;
    act(() => frames.run(32));
    expect(result.current).toBe(true);
    expect(frames.pending()).toBe(0);
  });

  it('asks for no frame while the cursor is still', () => {
    renderFlag(100);

    expect(frames.pending()).toBe(0);
  });

  it('measures again when the window changes size', () => {
    const { result } = renderFlag(274);

    setWindowWidth(1440);
    fireEvent(window, new Event('resize'));
    expect(result.current).toBe(false);

    setWindowWidth(320);
    fireEvent(window, new Event('resize'));
    expect(result.current).toBe(true);
  });

  it('keeps one frame at a time when the window changes size during a glide', () => {
    const { place, rerender } = renderFlag(100);

    place.isGliding = true;
    rerender({ x: 0.9 });
    fireEvent(window, new Event('resize'));

    expect(frames.pending()).toBe(1);
  });

  it('stops following the cursor and the window once it leaves', () => {
    const { place, rerender, unmount } = renderFlag(100);
    const removeListener = vi.spyOn(window, 'removeEventListener');

    place.isGliding = true;
    rerender({ x: 0.9 });
    removeListener.mockClear();
    unmount();

    expect(frames.pending()).toBe(0);
    expect(removeListener).toHaveBeenCalledWith('resize', expect.any(Function));
  });

  it('leaves the label on the right without a cursor', () => {
    const { result } = renderHook(() => useIsFlagLeft({ cursorRef: { current: null }, x: 1 }));

    expect(result.current).toBe(false);
  });
});
