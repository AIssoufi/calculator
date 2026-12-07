import { renderHook } from '@testing-library/react';

import { createEffectsRuntime } from '../../../createEffectsRuntime';
import { getEffectsRuntime } from '../../../runtime';
import {
  createFakeContext,
  stubAnimationFrames,
  stubMatchMedia,
  stubTokenStyles,
  waitForEffectsRuntime,
  type FrameQueue
} from '../../../testUtils';
import { useEffectsRuntime } from './useEffectsRuntime';
import { loadEffectsRuntime } from './loadEffectsRuntime';

vi.mock('./loadEffectsRuntime', { spy: true });

/** A ref that holds a canvas drawing on a fake context, or nothing. */
const createCanvasRef = (hasCanvas = true) => {
  if (!hasCanvas) {
    return { current: null };
  }

  const canvas = document.createElement('canvas');

  vi.spyOn(canvas, 'getContext').mockReturnValue(createFakeContext());

  return { current: canvas };
};

/** Holds the load of the particle engine until the test lets it end. */
const holdEngineLoad = () => {
  let resolveLoad: (create: typeof createEffectsRuntime) => void = () => {};
  const load = new Promise<typeof createEffectsRuntime>(resolve => {
    resolveLoad = resolve;
  });

  vi.mocked(loadEffectsRuntime).mockReturnValueOnce(load);

  return {
    /** Ends the load, and waits until the hook has used the engine. */
    finish: async () => {
      resolveLoad(createEffectsRuntime);
      await load;
    }
  };
};

let frames: FrameQueue;

beforeEach(() => {
  stubMatchMedia(false);
  frames = stubAnimationFrames();
  stubTokenStyles();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useEffectsRuntime', () => {
  it('creates the engines on the two canvases once loaded, and destroys them at unmount', async () => {
    const { unmount } = renderHook(() =>
      useEffectsRuntime({
        ambientRef: createCanvasRef(),
        fxRef: createCanvasRef(),
        intensity: null
      })
    );

    await waitForEffectsRuntime();

    unmount();

    expect(getEffectsRuntime()).toBeNull();
    expect(frames.pending()).toBe(0);
  });

  it.each([
    ['the dust', false, true],
    ['the bursts', true, false]
  ])('loads and creates no engine while the canvas of %s is missing', (_, hasAmbient, hasFx) => {
    renderHook(() =>
      useEffectsRuntime({
        ambientRef: createCanvasRef(hasAmbient),
        fxRef: createCanvasRef(hasFx),
        intensity: 1
      })
    );

    expect(loadEffectsRuntime).not.toHaveBeenCalled();
    expect(getEffectsRuntime()).toBeNull();
  });

  it('applies the intensity given to both engines, and its changes', async () => {
    const ambientRef = createCanvasRef();
    const fxRef = createCanvasRef();
    const { rerender, unmount } = renderHook(
      ({ intensity }: { intensity: number | null }) =>
        useEffectsRuntime({ ambientRef, fxRef, intensity }),
      { initialProps: { intensity: 0.4 } }
    );

    const runtime = await waitForEffectsRuntime();

    expect([runtime.ambient.intensity, runtime.fx.intensity]).toEqual([0.4, 0.4]);

    rerender({ intensity: 0 });

    expect(runtime.fx.intensity).toBe(0);

    unmount();
  });

  it('applies an intensity chosen while the engine loads', async () => {
    const load = holdEngineLoad();
    const ambientRef = createCanvasRef();
    const fxRef = createCanvasRef();
    const { rerender, unmount } = renderHook(
      ({ intensity }: { intensity: number | null }) =>
        useEffectsRuntime({ ambientRef, fxRef, intensity }),
      { initialProps: { intensity: 1 } }
    );

    rerender({ intensity: 0.4 });
    await load.finish();

    expect(getEffectsRuntime()?.ambient.intensity).toBe(0.4);
    expect(getEffectsRuntime()?.fx.intensity).toBe(0.4);

    unmount();
  });

  it('creates nothing once unmounted before the engine loads', async () => {
    const load = holdEngineLoad();
    const { unmount } = renderHook(() =>
      useEffectsRuntime({ ambientRef: createCanvasRef(), fxRef: createCanvasRef(), intensity: 1 })
    );

    unmount();
    await load.finish();

    expect(getEffectsRuntime()).toBeNull();
    expect(frames.pending()).toBe(0);
  });

  it('plays no effect, and throws nothing, when the engine does not load', async () => {
    const failure = Promise.reject(new Error('Failed to fetch dynamically imported module'));

    vi.mocked(loadEffectsRuntime).mockReturnValueOnce(failure);
    const { unmount } = renderHook(() =>
      useEffectsRuntime({ ambientRef: createCanvasRef(), fxRef: createCanvasRef(), intensity: 1 })
    );

    await expect(failure).rejects.toThrow();

    expect(getEffectsRuntime()).toBeNull();
    expect(() => unmount()).not.toThrow();
  });
});
