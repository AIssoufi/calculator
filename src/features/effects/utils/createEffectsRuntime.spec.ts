import {
  createFakeContext,
  stubTokenStyles,
  stubAnimationFrames,
  stubMatchMedia
} from '../testUtils';
import { createEffectsRuntime } from './createEffectsRuntime';

/** Creates two canvases that draw on fake contexts, of the size of a phone. */
const createCanvases = () => {
  const contexts = [createFakeContext(), createFakeContext()];
  const [ambientCanvas, fxCanvas] = contexts.map(context => {
    const canvas = document.createElement('canvas');

    vi.spyOn(canvas, 'getContext').mockReturnValue(context);
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ width: 390, height: 844 })
    );

    return canvas;
  });

  return { ambientCanvas, fxCanvas, contexts };
};

beforeEach(() => {
  stubMatchMedia(false);
  stubTokenStyles();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('createEffectsRuntime', () => {
  it('reads the tokens in the CSS variables of the page', () => {
    const runtime = createEffectsRuntime(createCanvases());

    expect(runtime.tokens.counts.ambientMobile).toBe(60);
    expect(runtime.tokens.colors.cyan).toBe('#2ef2ff');
  });

  it('starts the dust on the canvas under the calculator only', () => {
    const frames = stubAnimationFrames();
    const { contexts, ...canvases } = createCanvases();

    createEffectsRuntime(canvases);
    frames.run(100);

    expect(contexts[0].callsOf('fill')).toHaveLength(2 * 60);
    expect(contexts[1].callsOf('fill')).toEqual([]);
  });
});
