import { renderHook } from '@testing-library/react';

import { getEffectsRuntime } from '../../../runtime';
import {
  createFakeContext,
  stubAnimationFrames,
  stubMatchMedia,
  stubTokenStyles
} from '../../../testUtils';
import { useEffectsRuntime } from './useEffectsRuntime';

/** A ref that holds a canvas drawing on a fake context, or nothing. */
const createCanvasRef = (hasCanvas = true) => {
  if (!hasCanvas) {
    return { current: null };
  }

  const canvas = document.createElement('canvas');

  vi.spyOn(canvas, 'getContext').mockReturnValue(createFakeContext());

  return { current: canvas };
};

beforeEach(() => {
  stubMatchMedia(false);
  stubAnimationFrames();
  stubTokenStyles();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useEffectsRuntime', () => {
  it('creates the engines on the two canvases, and destroys them at unmount', () => {
    const { unmount } = renderHook(() =>
      useEffectsRuntime({
        ambientRef: createCanvasRef(),
        fxRef: createCanvasRef(),
        intensity: null
      })
    );

    expect(getEffectsRuntime()).not.toBeNull();

    unmount();

    expect(getEffectsRuntime()).toBeNull();
  });

  it.each([
    ['the dust', false, true],
    ['the bursts', true, false]
  ])('creates no engine while the canvas of %s is missing', (_, hasAmbient, hasFx) => {
    renderHook(() =>
      useEffectsRuntime({
        ambientRef: createCanvasRef(hasAmbient),
        fxRef: createCanvasRef(hasFx),
        intensity: 1
      })
    );

    expect(getEffectsRuntime()).toBeNull();
  });

  it('applies the intensity given to both engines, and its changes', () => {
    const ambientRef = createCanvasRef();
    const fxRef = createCanvasRef();
    const { rerender, unmount } = renderHook(
      ({ intensity }: { intensity: number | null }) =>
        useEffectsRuntime({ ambientRef, fxRef, intensity }),
      { initialProps: { intensity: 0.4 } }
    );

    expect(getEffectsRuntime()?.ambient.intensity).toBe(0.4);

    rerender({ intensity: 0 });

    expect(getEffectsRuntime()?.fx.intensity).toBe(0);

    unmount();
  });
});
