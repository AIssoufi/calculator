import { describe, expect, it } from 'vitest';

import { isMoving, isNearRightEdge } from './utils';

describe('isNearRightEdge', () => {
  it.each([
    { room: 145, expected: false },
    { room: 144, expected: false },
    { room: 143.9, expected: true },
    { room: 46, expected: true },
    { room: 0, expected: true },
    { room: -20, expected: true }
  ])('answers $expected with $room px left on the right of the cursor', ({ room, expected }) => {
    expect(isNearRightEdge({ cursorLeft: 1000 - room, windowWidth: 1000 })).toBe(expected);
  });

  it('leaves the label on the right of a cursor at the left of the window, or before it', () => {
    expect(isNearRightEdge({ cursorLeft: 0, windowWidth: 320 })).toBe(false);
    expect(isNearRightEdge({ cursorLeft: -10, windowWidth: 320 })).toBe(false);
  });
});

describe('isMoving', () => {
  /** An element on which some animations run, or in a browser that cannot tell. */
  const createElement = (getAnimations?: () => Animation[]) =>
    Object.assign(document.createElement('div'), { getAnimations });

  it('tells whether an animation runs on the element', () => {
    expect(isMoving(createElement(() => [{} as Animation]))).toBe(true);
    expect(isMoving(createElement(() => []))).toBe(false);
  });

  it('answers no in a browser that cannot tell', () => {
    expect(isMoving(createElement())).toBe(false);
  });
});
