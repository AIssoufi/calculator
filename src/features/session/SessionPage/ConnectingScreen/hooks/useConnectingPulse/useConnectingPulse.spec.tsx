import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeRuntime, readTokenProperty } from '../../../../../effects/testUtils';
import type { EffectsRuntime } from '../../../../../effects/engine/types';
import { useConnectingPulse } from './useConnectingPulse';

/** The period of the rings, `--dur-shimmer`. */
const PERIOD_MS = 1_400;

/** The violet of the first guest, `--peer-1`. */
const VIOLET = '#b58cff';

/** Gives an element whose center is (50, 30). */
const createCore = () => {
  const element = document.createElement('div');

  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(
    DOMRect.fromRect({ x: 10, y: 10, width: 80, height: 40 })
  );

  return element;
};

describe('useConnectingPulse', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('rings around the core at once, then every period', () => {
    const runtime = createFakeRuntime() as unknown as EffectsRuntime;
    const ref = { current: createCore() };

    renderHook(() =>
      useConnectingPulse({ ref, readProperty: readTokenProperty, getRuntime: () => runtime })
    );

    expect(runtime.fx.ring).toHaveBeenCalledWith({
      x: 50,
      y: 30,
      colors: [runtime.tokens.colors.cyan, VIOLET]
    });
    expect(runtime.ambient.wave).toHaveBeenCalledWith({
      x: 50,
      y: 30,
      color: runtime.tokens.colors.cyan
    });

    vi.advanceTimersByTime(PERIOD_MS * 2);

    expect(runtime.fx.ring).toHaveBeenCalledTimes(3);
  });

  it('stops once unmounted', () => {
    const runtime = createFakeRuntime() as unknown as EffectsRuntime;
    const { unmount } = renderHook(() =>
      useConnectingPulse({
        ref: { current: createCore() },
        readProperty: readTokenProperty,
        getRuntime: () => runtime
      })
    );

    unmount();
    vi.advanceTimersByTime(PERIOD_MS * 3);

    expect(runtime.fx.ring).toHaveBeenCalledOnce();
  });

  it('rings in cyan alone when the violet is missing', () => {
    const runtime = createFakeRuntime() as unknown as EffectsRuntime;
    const readProperty = (name: string) => (name === '--peer-1' ? '' : readTokenProperty(name));

    renderHook(() =>
      useConnectingPulse({
        ref: { current: createCore() },
        readProperty,
        getRuntime: () => runtime
      })
    );

    expect(runtime.fx.ring).toHaveBeenCalledWith(
      expect.objectContaining({ colors: [runtime.tokens.colors.cyan, runtime.tokens.colors.cyan] })
    );
  });

  it('waits for the engines and the core', () => {
    let runtime: EffectsRuntime | null = null;
    const ref: { current: HTMLElement | null } = { current: null };

    renderHook(() =>
      useConnectingPulse({ ref, readProperty: readTokenProperty, getRuntime: () => runtime })
    );
    runtime = createFakeRuntime() as unknown as EffectsRuntime;
    vi.advanceTimersByTime(PERIOD_MS);

    expect(runtime.fx.ring).not.toHaveBeenCalled();

    ref.current = createCore();
    vi.advanceTimersByTime(PERIOD_MS);

    expect(runtime.fx.ring).toHaveBeenCalledOnce();
  });

  it('plays nothing without a period', () => {
    const runtime = createFakeRuntime() as unknown as EffectsRuntime;

    renderHook(() =>
      useConnectingPulse({
        ref: { current: createCore() },
        readProperty: () => '',
        getRuntime: () => runtime
      })
    );
    vi.advanceTimersByTime(PERIOD_MS * 3);

    expect(runtime.fx.ring).not.toHaveBeenCalled();
  });
});
