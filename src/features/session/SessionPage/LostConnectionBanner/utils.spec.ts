import { describe, expect, it } from 'vitest';

import { getSecondsLeft } from './utils';

describe('getSecondsLeft', () => {
  it('counts 5 at the start of a delay of 5 s', () => {
    expect(getSecondsLeft({ until: 5_000, now: 0 })).toBe(5);
  });

  it('rounds a part of a second up', () => {
    expect(getSecondsLeft({ until: 5_000, now: 600 })).toBe(5);
    expect(getSecondsLeft({ until: 5_000, now: 1_000 })).toBe(4);
    expect(getSecondsLeft({ until: 5_000, now: 4_001 })).toBe(1);
  });

  it.each([
    ['at the end', 5_000],
    ['past the end', 9_000]
  ])('never counts below 1, %s', (_, now) => {
    expect(getSecondsLeft({ until: 5_000, now })).toBe(1);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY])('counts 1 for an end of %s', until => {
    expect(getSecondsLeft({ until, now: 0 })).toBe(1);
  });
});
