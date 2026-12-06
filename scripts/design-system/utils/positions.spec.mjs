import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { REASONS } from '../rules.mjs';
import { blank, offsetValues, sortByIndex } from './positions.mjs';

const color = { index: 2, text: '#fff', reason: REASONS.color };
const length = { index: 0, text: '12px', reason: REASONS.length };

describe('blank', () => {
  it('replaces every character with a space', () => {
    assert.equal(blank('#fff 12px'), '         ');
  });

  it('keeps the line breaks, so that lines still count', () => {
    assert.equal(blank('a\nbc\n'), ' \n  \n');
  });

  for (const value of ['', undefined, null, 12]) {
    it(`gives an empty text for ${JSON.stringify(value) ?? 'undefined'}`, () => {
      assert.equal(blank(value), '');
    });
  }
});

describe('offsetValues', () => {
  it('moves each value by the offset, and keeps the rest', () => {
    assert.deepEqual(offsetValues({ values: [color, length], offset: 10 }), [
      { ...color, index: 12 },
      { ...length, index: 10 }
    ]);
  });

  it('keeps the positions with an offset of zero', () => {
    assert.deepEqual(offsetValues({ values: [color], offset: 0 }), [color]);
  });

  it('does not change the values it is given', () => {
    offsetValues({ values: [color], offset: 5 });

    assert.equal(color.index, 2);
  });

  for (const values of [[], undefined, null]) {
    it(`gives no value for ${JSON.stringify(values) ?? 'undefined'}`, () => {
      assert.deepEqual(offsetValues({ values, offset: 3 }), []);
    });
  }
});

describe('sortByIndex', () => {
  it('sorts the values by position', () => {
    assert.deepEqual(sortByIndex([color, length]), [length, color]);
  });

  it('leaves the list it is given in its order', () => {
    const values = [color, length];

    sortByIndex(values);

    assert.deepEqual(values, [color, length]);
  });

  for (const values of [[], undefined, null]) {
    it(`gives no value for ${JSON.stringify(values) ?? 'undefined'}`, () => {
      assert.deepEqual(sortByIndex(values), []);
    });
  }
});
