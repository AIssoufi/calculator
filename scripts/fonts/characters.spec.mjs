import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  getRequiredCodePoints,
  MISSING_CHARACTERS_BY_FAMILY,
  NARROW_NO_BREAK_SPACE
} from './characters.mjs';
import { FONT_FAMILIES } from './constants.mjs';
import { codePointsOf } from './utils/code-points.mjs';

/** Printable characters of Basic Latin, from the space to the tilde. */
const BASIC_LATIN_COUNT = 95;

describe('getRequiredCodePoints', () => {
  const codePoints = getRequiredCodePoints();

  it('gives each code point once, in ascending order', () => {
    const sortedUniqueCodePoints = [...new Set(codePoints)].sort((first, second) => first - second);

    assert.deepEqual(codePoints, sortedUniqueCodePoints);
  });

  it('holds Basic Latin from the space to the tilde, and no control character', () => {
    const basicLatin = codePoints.filter(codePoint => codePoint < 0x80);

    assert.equal(basicLatin.length, BASIC_LATIN_COUNT);
    assert.equal(basicLatin[0], 0x20);
    assert.equal(basicLatin.at(-1), 0x7e);
  });

  it('holds the letters of French, the number format and the signs of the issue', () => {
    const characters = 'éèêëàâäçîïôöùûüÿœŒæÆŸÇ×÷±…’«»·';

    for (const codePoint of [...codePointsOf(characters), NARROW_NO_BREAK_SPACE, 0x2212]) {
      assert.ok(codePoints.includes(codePoint), `U+${codePoint.toString(16)} is required`);
    }
  });
});

describe('MISSING_CHARACTERS_BY_FAMILY', () => {
  const familyNames = FONT_FAMILIES.map(({ family }) => family);

  it('names only the families of the site', () => {
    for (const family of Object.keys(MISSING_CHARACTERS_BY_FAMILY)) {
      assert.ok(familyNames.includes(family), `${family} is a family of the site`);
    }
  });

  it('lists only required characters', () => {
    const requiredCodePoints = getRequiredCodePoints();

    for (const codePoints of Object.values(MISSING_CHARACTERS_BY_FAMILY)) {
      for (const codePoint of codePoints) {
        assert.ok(requiredCodePoints.includes(codePoint));
      }
    }
  });
});
