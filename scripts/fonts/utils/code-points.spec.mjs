import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  codePointsOf,
  formatCodePoint,
  formatUnicodeRanges,
  isCodePoint,
  rangeOfCodePoints
} from './code-points.mjs';

describe('isCodePoint', () => {
  for (const value of [0, 0x41, 0x202f, 0x10ffff]) {
    it(`accepts ${value}`, () => {
      assert.equal(isCodePoint(value), true);
    });
  }

  for (const value of [-1, 0x110000, 1.5, NaN, Infinity, '65', null, undefined]) {
    it(`rejects ${String(value)}`, () => {
      assert.equal(isCodePoint(value), false);
    });
  }
});

describe('codePointsOf', () => {
  it('gives the code point of each character, in order', () => {
    assert.deepEqual(codePointsOf('a×é'), [0x61, 0xd7, 0xe9]);
  });

  it('counts a character outside the Basic Multilingual Plane once', () => {
    assert.deepEqual(codePointsOf('😀'), [0x1f600]);
  });

  for (const value of ['', null, undefined, 42]) {
    it(`gives no code point for ${JSON.stringify(value)}`, () => {
      assert.deepEqual(codePointsOf(value), []);
    });
  }
});

describe('rangeOfCodePoints', () => {
  it('gives the range with both bounds', () => {
    assert.deepEqual(rangeOfCodePoints({ first: 0x30, last: 0x33 }), [0x30, 0x31, 0x32, 0x33]);
  });

  it('gives a single code point when both bounds are equal', () => {
    assert.deepEqual(rangeOfCodePoints({ first: 0x20, last: 0x20 }), [0x20]);
  });

  it('gives nothing when the first bound comes after the last', () => {
    assert.deepEqual(rangeOfCodePoints({ first: 0x7e, last: 0x20 }), []);
  });

  for (const bounds of [
    { first: -1, last: 0x20 },
    { first: 0x20, last: 0x110000 },
    { first: 0.5, last: 2 },
    { first: undefined, last: 0x20 }
  ]) {
    it(`gives nothing for the bounds ${JSON.stringify(bounds)}`, () => {
      assert.deepEqual(rangeOfCodePoints(bounds), []);
    });
  }
});

describe('formatCodePoint', () => {
  it('writes four upper-case hexadecimal digits at least', () => {
    assert.equal(formatCodePoint(0x20), 'U+0020');
    assert.equal(formatCodePoint(0x202f), 'U+202F');
  });

  it('writes more digits past U+FFFF', () => {
    assert.equal(formatCodePoint(0x1f600), 'U+1F600');
  });

  for (const value of [-1, 0x110000, 1.5, NaN, '32']) {
    it(`refuses ${String(value)}`, () => {
      assert.throws(() => formatCodePoint(value), RangeError);
    });
  }
});

describe('formatUnicodeRanges', () => {
  it('joins consecutive code points into ranges, whatever their order', () => {
    assert.equal(formatUnicodeRanges([0xd7, 0x22, 0x20, 0x21]), 'U+0020-0022,U+00D7');
  });

  it('counts a duplicate once', () => {
    assert.equal(formatUnicodeRanges([0x20, 0x20, 0x21]), 'U+0020-0021');
  });

  it('writes a lone code point without a range', () => {
    assert.equal(formatUnicodeRanges([0x2212]), 'U+2212');
  });

  it('gives an empty text for no code point', () => {
    assert.equal(formatUnicodeRanges([]), '');
  });

  it('refuses a value that is not a code point', () => {
    assert.throws(() => formatUnicodeRanges([0x20, -5]), RangeError);
  });
});
