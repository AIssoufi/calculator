import { createFakeContext } from '../../testUtils';
import { pickOpaquePoints, sampleTextPoints, thinPoints } from './text';

/** Builds the pixels of an image whose alpha is given row by row, one value a pixel. */
const toImageData = (alphas: number[][]) =>
  Uint8ClampedArray.from(alphas.flat().flatMap(alpha => [255, 255, 255, alpha]));

describe('pickOpaquePoints', () => {
  const data = toImageData([
    [0, 200, 0, 255],
    [255, 0, 129, 0],
    [0, 0, 0, 128]
  ]);

  it('keeps the pixels whose alpha is over the threshold', () => {
    expect(pickOpaquePoints({ data, width: 4, height: 3, step: 1, alphaThreshold: 128 })).toEqual([
      { x: 1, y: 0 },
      { x: 3, y: 0 },
      { x: 0, y: 1 },
      { x: 2, y: 1 }
    ]);
  });

  it('samples one pixel every step, in both directions', () => {
    expect(pickOpaquePoints({ data, width: 4, height: 3, step: 2, alphaThreshold: 128 })).toEqual(
      []
    );
    expect(pickOpaquePoints({ data, width: 4, height: 3, step: 3, alphaThreshold: 128 })).toEqual([
      { x: 3, y: 0 }
    ]);
  });

  it.each([0, -1, Number.NaN])('samples nothing with a step of %d', step => {
    expect(pickOpaquePoints({ data, width: 4, height: 3, step, alphaThreshold: 128 })).toEqual([]);
  });

  it('samples nothing in an empty image, and reads a missing pixel as transparent', () => {
    expect(pickOpaquePoints({ data, width: 0, height: 3, step: 1, alphaThreshold: 128 })).toEqual(
      []
    );
    expect(
      pickOpaquePoints({ data: [], width: 2, height: 2, step: 1, alphaThreshold: 128 })
    ).toEqual([]);
  });
});

describe('thinPoints', () => {
  const points = Array.from({ length: 10 }, (_, x) => ({ x, y: 0 }));

  it('keeps every point under the cap', () => {
    expect(thinPoints({ points, maxCount: 10 })).toHaveLength(10);
  });

  it('keeps evenly spaced points, at most the cap', () => {
    expect(thinPoints({ points, maxCount: 4 }).map(({ x }) => x)).toEqual([0, 3, 6, 9]);
    expect(thinPoints({ points, maxCount: 5 }).map(({ x }) => x)).toEqual([0, 2, 4, 6, 8]);
  });

  it.each([0, -3, Number.NaN])('keeps nothing with a cap of %d', maxCount => {
    expect(thinPoints({ points, maxCount })).toEqual([]);
  });
});

describe('sampleTextPoints', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('draws the text right-aligned on its own canvas, and gives the points of its pixels', () => {
    const context = createFakeContext();

    context.imageData = {
      data: toImageData([
        [255, 0],
        [0, 255]
      ]),
      width: 2,
      height: 2
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);

    const points = sampleTextPoints({
      size: { width: 1.5, height: 2 },
      text: '1 250',
      font: '500 64px "Chakra Petch"',
      color: '#eef1ff',
      step: 1,
      maxCount: 10
    });

    expect(points).toEqual([
      { x: 0, y: 0 },
      { x: 1, y: 1 }
    ]);
    expect(context.callsOf('fillText')[0].args).toEqual(['1 250', 2, 2 * 0.82]);
    expect(context).toMatchObject({ font: '500 64px "Chakra Petch"', textAlign: 'right' });
  });

  it('gives no point when the browser cannot draw, or the box is empty', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    const options = { text: '0', font: '64px serif', color: '#fff', step: 3, maxCount: 420 };

    expect(sampleTextPoints({ ...options, size: { width: 100, height: 60 } })).toEqual([]);
    expect(sampleTextPoints({ ...options, size: { width: 0, height: 60 } })).toEqual([]);
  });
});
