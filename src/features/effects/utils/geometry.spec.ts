import { createTestTokens } from '../testUtils';
import {
  getCenter,
  getFont,
  getLineUnderScreen,
  getRect,
  getResultArea,
  getShardsOrigin
} from './geometry';

const TOKENS = createTestTokens();
const BOX = { x: 40, y: 100, width: 320, height: 160 };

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

    expect(getFont(element)).toBe('italic 500 64px "Chakra Petch", sans-serif');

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
