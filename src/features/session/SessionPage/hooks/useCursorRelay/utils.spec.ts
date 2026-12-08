import { describe, expect, it } from 'vitest';

import { toCursorPosition } from './utils';

/** A body of 400 × 600 at 100, 50 in the window. */
const BOX = { left: 100, top: 50, width: 400, height: 600 };

describe('toCursorPosition', () => {
  it('gives the point in fractions of the body, from its top left corner', () => {
    expect(toCursorPosition({ box: BOX, clientX: 300, clientY: 200 })).toEqual({ x: 0.5, y: 0.25 });
  });

  it('gives the corners of the body, its edges included', () => {
    expect(toCursorPosition({ box: BOX, clientX: 100, clientY: 50 })).toEqual({ x: 0, y: 0 });
    expect(toCursorPosition({ box: BOX, clientX: 500, clientY: 650 })).toEqual({ x: 1, y: 1 });
  });

  it.each([
    ['left of the body', 99, 200],
    ['right of it', 501, 200],
    ['above it', 300, 49],
    ['below it', 300, 651]
  ])('gives null for a pointer %s', (_, clientX, clientY) => {
    expect(toCursorPosition({ box: BOX, clientX, clientY })).toBeNull();
  });

  it.each([
    ['an empty box', { ...BOX, width: 0, height: 0 }],
    ['a box of negative width', { ...BOX, width: -400 }],
    ['a box of infinite height', { ...BOX, height: Number.POSITIVE_INFINITY }],
    ['a box of NaN width', { ...BOX, width: Number.NaN }]
  ])('gives null for %s', (_, box) => {
    expect(toCursorPosition({ box, clientX: 300, clientY: 200 })).toBeNull();
  });

  it('gives null for a pointer whose position is not a number', () => {
    expect(toCursorPosition({ box: BOX, clientX: Number.NaN, clientY: 200 })).toBeNull();
  });
});
