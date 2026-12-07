import { renderHook } from '@testing-library/react';

import { createSparks } from '../../../../effects/engine/createSparks';
import { createFakeSparks, createTestTokens, stubTokenStyles } from '../../../../effects/testUtils';
import type { EffectsSetting } from '../../../../effects/types';
import { usePreviewSparks } from './usePreviewSparks';

vi.mock('../../../../effects/engine/createSparks', () => ({ createSparks: vi.fn() }));

/** The center of a segment, where a preview burst starts. */
const ORIGIN = { x: 153, y: 200 };

/** Renders the hook on a canvas, or on none, with an engine whose methods are spies. */
const renderPreview = (hasCanvas = true) => {
  const engine = createFakeSparks(0);
  const canvasRef = { current: hasCanvas ? document.createElement('canvas') : null };

  vi.mocked(createSparks).mockReturnValue(engine);

  return { ...renderHook(() => usePreviewSparks(canvasRef)), engine, canvasRef };
};

beforeEach(() => {
  stubTokenStyles();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.mocked(createSparks).mockReset();
});

describe('usePreviewSparks', () => {
  it('creates an engine on the canvas, off until a setting is chosen', () => {
    const { canvasRef } = renderPreview();

    expect(createSparks).toHaveBeenCalledExactlyOnceWith({
      canvas: canvasRef.current,
      tokens: createTestTokens(),
      intensity: 0
    });
  });

  it('plays 26 points of cyan, magenta and amber from the segment, at full intensity', () => {
    const { result, engine } = renderPreview();
    const { colors } = createTestTokens();

    result.current({ setting: 'full', origin: ORIGIN });

    expect(engine.setIntensity).toHaveBeenCalledExactlyOnceWith(1);
    expect(engine.burst).toHaveBeenCalledExactlyOnceWith({
      ...ORIGIN,
      count: 26,
      colors: [colors.cyan, colors.magenta, colors.amber]
    });
  });

  it.each([
    ['soft', 0.4],
    ['off', 0]
  ] as const)('plays the burst of %s at its intensity, %s', (setting, intensity) => {
    const { result, engine } = renderPreview();

    result.current({ setting, origin: ORIGIN });

    expect(engine.setIntensity).toHaveBeenCalledExactlyOnceWith(intensity);
    expect(engine.burst).toHaveBeenCalledOnce();
  });

  it.each(['loud', '', null, 'toString'])('plays nothing for the unknown setting %j', setting => {
    const { result, engine } = renderPreview();

    result.current({ setting: setting as unknown as EffectsSetting, origin: ORIGIN });

    expect(engine.setIntensity).not.toHaveBeenCalled();
    expect(engine.burst).not.toHaveBeenCalled();
  });

  it('plays nothing without a canvas', () => {
    const { result, engine } = renderPreview(false);

    result.current({ setting: 'full', origin: ORIGIN });

    expect(createSparks).not.toHaveBeenCalled();
    expect(engine.burst).not.toHaveBeenCalled();
  });

  it('destroys the engine at unmount, and plays nothing after', () => {
    const { result, engine, unmount } = renderPreview();
    const playPreview = result.current;

    unmount();
    playPreview({ setting: 'full', origin: ORIGIN });

    expect(engine.destroy).toHaveBeenCalledOnce();
    expect(engine.burst).not.toHaveBeenCalled();
  });
});
