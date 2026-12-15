import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createRandom, expandBox, scatterDots, toDataUrl, unionBoxes } from './utils.mjs';

const PAGE = { width: 100, height: 100 };

describe('unionBoxes', () => {
  it('returns the only box as it is', () => {
    assert.deepEqual(unionBoxes([{ x: 3, y: 4, width: 5, height: 6 }]), {
      x: 3,
      y: 4,
      width: 5,
      height: 6
    });
  });

  it('holds boxes apart from each other', () => {
    assert.deepEqual(
      unionBoxes([
        { x: 0, y: 0, width: 10, height: 10 },
        { x: 20, y: 5, width: 10, height: 10 }
      ]),
      { x: 0, y: 0, width: 30, height: 15 }
    );
  });

  it('holds a box inside another', () => {
    assert.deepEqual(
      unionBoxes([
        { x: 0, y: 0, width: 50, height: 50 },
        { x: 10, y: 10, width: 5, height: 5 }
      ]),
      { x: 0, y: 0, width: 50, height: 50 }
    );
  });

  it('keeps negative and fractional edges', () => {
    assert.deepEqual(
      unionBoxes([
        { x: -2.5, y: 1, width: 3, height: 1 },
        { x: 4, y: -1, width: 1.5, height: 1 }
      ]),
      { x: -2.5, y: -1, width: 8, height: 3 }
    );
  });

  it('refuses no box at all', () => {
    assert.throws(() => unionBoxes([]), /at least one box/);
  });
});

describe('expandBox', () => {
  it('adds the margin on each side', () => {
    assert.deepEqual(
      expandBox({ box: { x: 30, y: 30, width: 10, height: 10 }, margin: 5, bounds: PAGE }),
      { x: 25, y: 25, width: 20, height: 20 }
    );
  });

  it('stays inside the page', () => {
    assert.deepEqual(
      expandBox({ box: { x: 5, y: 30, width: 10, height: 10 }, margin: 20, bounds: PAGE }),
      { x: 0, y: 10, width: 35, height: 50 }
    );
    assert.deepEqual(
      expandBox({ box: { x: 85, y: 85, width: 10, height: 10 }, margin: 20, bounds: PAGE }),
      { x: 65, y: 65, width: 35, height: 35 }
    );
  });

  it('rounds outwards to whole pixels', () => {
    assert.deepEqual(
      expandBox({ box: { x: 10.4, y: 10.6, width: 5.2, height: 5.1 }, margin: 0, bounds: PAGE }),
      { x: 10, y: 10, width: 6, height: 6 }
    );
  });

  it('keeps the box with no margin', () => {
    assert.deepEqual(
      expandBox({ box: { x: 1, y: 2, width: 3, height: 4 }, margin: 0, bounds: PAGE }),
      { x: 1, y: 2, width: 3, height: 4 }
    );
  });

  it('gives an empty clip for a box outside the page', () => {
    const clip = expandBox({
      box: { x: 150, y: 150, width: 10, height: 10 },
      margin: 5,
      bounds: PAGE
    });

    assert.equal(clip.width, 0);
    assert.equal(clip.height, 0);
  });
});

describe('createRandom', () => {
  const draw = ({ seed, count }) => {
    const random = createRandom(seed);

    return Array.from({ length: count }, () => random());
  };

  it('gives the same numbers for the same seed', () => {
    assert.deepEqual(draw({ seed: 2018, count: 5 }), draw({ seed: 2018, count: 5 }));
  });

  it('gives other numbers for another seed', () => {
    assert.notDeepEqual(draw({ seed: 1, count: 5 }), draw({ seed: 2, count: 5 }));
  });

  it('draws numbers in [0, 1) that vary', () => {
    const numbers = draw({ seed: 7, count: 1000 });

    assert.ok(numbers.every(number => number >= 0 && number < 1));
    assert.ok(new Set(numbers).size > 990);
  });

  it('takes a seed of 0, a negative seed and a fractional seed', () => {
    for (const seed of [0, -1, 2.7]) {
      const numbers = draw({ seed, count: 3 });

      assert.ok(numbers.every(Number.isFinite));
    }

    assert.deepEqual(draw({ seed: 2.7, count: 3 }), draw({ seed: 2, count: 3 }));
  });
});

describe('scatterDots', () => {
  const COLORS = ['red', 'blue'];

  it('scatters the dots asked for inside the area, in the given colors', () => {
    const dots = scatterDots({ count: 50, width: 200, height: 100, seed: 3, colors: COLORS });

    assert.equal(dots.length, 50);

    for (const { x, y, size, color, opacity } of dots) {
      assert.ok(x >= 0 && x < 200);
      assert.ok(y >= 0 && y < 100);
      assert.ok(size >= 2 && size <= 7);
      assert.ok(COLORS.includes(color));
      assert.ok(opacity >= 0.25 && opacity <= 0.85);
    }
  });

  it('scatters the same dots for the same seed', () => {
    const params = { count: 10, width: 50, height: 50, seed: 9, colors: COLORS };

    assert.deepEqual(scatterDots(params), scatterDots(params));
  });

  it('scatters nothing for no color, no dot or a negative count', () => {
    assert.deepEqual(scatterDots({ count: 10, width: 50, height: 50, seed: 1, colors: [] }), []);
    assert.deepEqual(scatterDots({ count: 0, width: 50, height: 50, seed: 1, colors: COLORS }), []);
    assert.deepEqual(
      scatterDots({ count: -3, width: 50, height: 50, seed: 1, colors: COLORS }),
      []
    );
  });

  it('puts every dot at 0 on an area of no size', () => {
    const dots = scatterDots({ count: 3, width: 0, height: 0, seed: 1, colors: COLORS });

    assert.ok(dots.every(({ x, y }) => x === 0 && y === 0));
  });
});

describe('toDataUrl', () => {
  it('writes the bytes in base64 after their type', () => {
    assert.equal(
      toDataUrl({ bytes: new TextEncoder().encode('hi'), type: 'text/plain' }),
      'data:text/plain;base64,aGk='
    );
  });

  it('writes no bytes as an empty URL of their type', () => {
    assert.equal(
      toDataUrl({ bytes: new Uint8Array(0), type: 'image/png' }),
      'data:image/png;base64,'
    );
  });
});
