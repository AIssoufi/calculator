import { drawLogoMark, traceRoundedRect, type LogoMarkContext } from './logoMark';

/** The colors of the tokens, as the card gives them. */
const COLORS = { tile: '#05060d', border: '#262b4d', bars: '#ffc83d' };

/** Creates a context that records each call, and each fill and stroke with its color. */
const createRecordingContext = () => {
  const calls: unknown[][] = [];
  const record =
    (name: string) =>
    (...args: unknown[]) => {
      calls.push([name, ...args]);
    };
  const context = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    arcTo: record('arcTo'),
    beginPath: record('beginPath'),
    closePath: record('closePath'),
    moveTo: record('moveTo'),
    restore: record('restore'),
    save: record('save'),
    scale: record('scale'),
    translate: record('translate'),
    fill() {
      calls.push(['fill', this.fillStyle]);
    },
    stroke() {
      calls.push(['stroke', this.strokeStyle, this.lineWidth]);
    }
  };

  return { context: context as unknown as LogoMarkContext, calls };
};

describe('traceRoundedRect', () => {
  it('traces the four sides with corners of its radius, from the end of the top left corner', () => {
    const { context, calls } = createRecordingContext();

    traceRoundedRect({ context, rect: { x: 1, y: 2, width: 10, height: 6, radius: 3 } });

    expect(calls).toEqual([
      ['moveTo', 4, 2],
      ['arcTo', 11, 2, 11, 8, 3],
      ['arcTo', 11, 8, 1, 8, 3],
      ['arcTo', 1, 8, 1, 2, 3],
      ['arcTo', 1, 2, 11, 2, 3],
      ['closePath']
    ]);
  });

  it('traces sharp corners at a radius of 0', () => {
    const { context, calls } = createRecordingContext();

    traceRoundedRect({ context, rect: { x: 0, y: 0, width: 4, height: 4, radius: 0 } });

    expect(calls[0]).toEqual(['moveTo', 0, 0]);
    expect(calls.filter(([name]) => name === 'arcTo')).toHaveLength(4);
  });
});

describe('drawLogoMark', () => {
  it('draws the tile with its border, then the two bars, in the square of its size', () => {
    const { context, calls } = createRecordingContext();

    drawLogoMark({ context, left: 24, top: 20, size: 16, colors: COLORS });

    expect(calls.slice(0, 3)).toEqual([['save'], ['translate', 24, 20], ['scale', 0.25, 0.25]]);
    expect(calls).toContainEqual(['moveTo', 16, 1]);
    expect(calls.filter(([name]) => name === 'fill' || name === 'stroke')).toEqual([
      ['fill', COLORS.tile],
      // 1px of the context, whatever the scale of the sign.
      ['stroke', COLORS.border, 4],
      ['fill', COLORS.bars],
      ['fill', COLORS.bars]
    ]);
    expect(calls).toContainEqual(['moveTo', 18.5, 22]);
    expect(calls).toContainEqual(['moveTo', 18.5, 35]);
    expect(calls.at(-1)).toEqual(['restore']);
  });

  it('draws no spark, as below 24px', () => {
    const { context, calls } = createRecordingContext();

    drawLogoMark({ context, left: 0, top: 0, size: 18, colors: COLORS });

    expect(calls.filter(([name]) => name === 'beginPath')).toHaveLength(3);
  });

  it.each([0, -18, Number.NaN, Number.POSITIVE_INFINITY])('draws nothing at a size of %s', size => {
    const { context, calls } = createRecordingContext();

    drawLogoMark({ context, left: 24, top: 20, size, colors: COLORS });

    expect(calls).toEqual([]);
  });

  it('draws with empty colors, as the canvas then keeps its own, rather than failing', () => {
    const { context, calls } = createRecordingContext();

    expect(() =>
      drawLogoMark({
        context,
        left: 0,
        top: 0,
        size: 18,
        colors: { tile: '', border: '', bars: '' }
      })
    ).not.toThrow();
    expect(calls).toContainEqual(['fill', '']);
  });
});
