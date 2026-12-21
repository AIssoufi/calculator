import { createTestTokens } from '../testUtils';
import {
  getCenter,
  getFont,
  getLineUnderScreen,
  getRect,
  getResultArea,
  getShardsOrigin,
  getSweepLine,
  getTrailRowPoint,
  getTrailScreenPoint,
  overlapsVertically
} from './geometry';

const TOKENS = createTestTokens();
const BOX = { x: 40, y: 100, width: 320, height: 160 };

/**
 * What {@link getFont} gives for `italic 500 64px "Chakra Petch", sans-serif`: browsers quote a
 * family name that holds a space, jsdom 31 does not, and the font of a canvas reads both forms.
 */
const SHOWN_FONT = /^italic 500 64px ("Chakra Petch"|Chakra Petch), sans-serif$/;

describe('getRect', () => {
  it('gives the box of an element in the viewport', () => {
    const element = document.createElement('div');

    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect(BOX));

    expect(getRect(element)).toEqual(BOX);
  });
});

describe('getCenter', () => {
  it('gives the center of a box', () => {
    expect(getCenter(BOX)).toEqual({ x: 200, y: 180 });
  });
});

describe('getLineUnderScreen', () => {
  it('lays the line `space-2` under the screen, `space-8` out on each side', () => {
    expect(TOKENS.sizes).toMatchObject({ smallGap: 8, largeGap: 32 });
    expect(getLineUnderScreen({ rect: BOX, tokens: TOKENS })).toEqual({
      x: 8,
      y: 268,
      width: 384,
      height: 0
    });
  });
});

describe('getSweepLine', () => {
  const keysUnder = { x: 40, y: 280, width: 320, height: 368 };
  const keysBeside = { x: 384, y: 11, width: 376, height: 368 };

  it.each([
    ['under the screen', keysUnder],
    ['missing', null],
    ['overlapping the screen', { ...keysBeside, x: 359 }]
  ])('lays the line under the screen when the keys are %s', (_, keys) => {
    expect(getSweepLine({ screen: BOX, keys, tokens: TOKENS })).toEqual({
      rect: getLineUnderScreen({ rect: BOX, tokens: TOKENS }),
      isVertical: false
    });
  });

  it('runs the line down the middle of the gap when the keys stand right of the screen', () => {
    expect(getSweepLine({ screen: BOX, keys: keysBeside, tokens: TOKENS })).toEqual({
      rect: { x: 372, y: 11 - 32, width: 0, height: 368 + 64 },
      isVertical: true
    });
  });

  it('runs the line along the edge of the keys when they touch the screen', () => {
    const keys = { ...keysBeside, x: 360 };

    expect(getSweepLine({ screen: BOX, keys, tokens: TOKENS })).toMatchObject({
      rect: { x: 360, width: 0 },
      isVertical: true
    });
  });
});

describe('getShardsOrigin', () => {
  it('throws the shards `space-16` from the right end of the result, at mid-height', () => {
    expect(TOKENS.sizes.resultMargin).toBe(64);
    expect(getShardsOrigin({ rect: BOX, tokens: TOKENS })).toEqual({ x: 296, y: 180 });
  });
});

describe('getResultArea', () => {
  it('spans the width of the screen, from the top of the result to the bottom of the screen', () => {
    const result = { x: 300, y: 180, width: 40, height: 64 };

    expect(getResultArea({ screen: BOX, result })).toEqual({
      x: 40,
      y: 180,
      width: 320,
      height: 80
    });
  });

  it('has no height when the result lies below the screen', () => {
    const result = { x: 300, y: 400, width: 40, height: 64 };

    expect(getResultArea({ screen: BOX, result }).height).toBe(0);
  });
});

describe('getFont', () => {
  it('gives the font that the element shows its text in', () => {
    const element = document.createElement('div');

    element.style.font = 'italic 500 64px "Chakra Petch", sans-serif';
    document.body.append(element);

    expect(getFont(element)).toMatch(SHOWN_FONT);

    element.remove();
  });

  it('leaves out what the style does not give', () => {
    const element = document.createElement('div');

    element.style.fontSize = '44px';
    document.body.append(element);

    expect(getFont(element)).toContain('44px');
    expect(getFont(element)).not.toMatch(/^\s|\s\s|\s$/);

    element.remove();
  });
});

describe('getTrailScreenPoint', () => {
  it('meets the screen `space-8` from its right end, at mid-height (J51)', () => {
    expect(TOKENS.sizes.largeGap).toBe(32);
    expect(getTrailScreenPoint({ rect: BOX, tokens: TOKENS })).toEqual({ x: 328, y: 180 });
  });

  it('stays a gap from the right end, even for a box narrower than the gap', () => {
    const narrow = { x: 40, y: 100, width: 0, height: 0 };

    expect(getTrailScreenPoint({ rect: narrow, tokens: TOKENS })).toEqual({ x: 8, y: 100 });
  });
});

describe('getTrailRowPoint', () => {
  it('meets a row `space-8` from its top left corner, on its expression (J51)', () => {
    expect(getTrailRowPoint({ rect: BOX, tokens: TOKENS })).toEqual({ x: 72, y: 132 });
  });
});

describe('overlapsVertically', () => {
  const FRAME = { x: 0, y: 100, width: 300, height: 400 };

  it.each([
    ['inside the frame', { x: 0, y: 200, width: 300, height: 80 }],
    ['across its top edge', { x: 0, y: 60, width: 300, height: 80 }],
    ['across its bottom edge', { x: 0, y: 460, width: 300, height: 80 }],
    ['taller than the frame', { x: 0, y: 0, width: 300, height: 800 }],
    ['beside it, at a height it shows', { x: 600, y: 200, width: 300, height: 80 }]
  ])('accepts a box %s', (_name, rect) => {
    expect(overlapsVertically({ rect, frame: FRAME })).toBe(true);
  });

  it.each([
    ['above the frame', { x: 0, y: 0, width: 300, height: 80 }],
    ['below the frame', { x: 0, y: 600, width: 300, height: 80 }],
    ['ending on its top edge', { x: 0, y: 20, width: 300, height: 80 }],
    ['starting on its bottom edge', { x: 0, y: 500, width: 300, height: 80 }],
    ['without height', { x: 0, y: 200, width: 300, height: 0 }]
  ])('refuses a box %s', (_name, rect) => {
    expect(overlapsVertically({ rect, frame: FRAME })).toBe(false);
  });

  it('refuses any box in a frame without height', () => {
    const flat = { x: 0, y: 100, width: 300, height: 0 };

    expect(overlapsVertically({ rect: { ...FRAME }, frame: flat })).toBe(false);
  });
});
