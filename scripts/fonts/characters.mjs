import { codePointsOf, rangeOfCodePoints } from './utils/code-points.mjs';

/** First printable character of Basic Latin, the space. */
const BASIC_LATIN_FIRST = 0x20;

/** Last printable character of Basic Latin, the tilde. */
const BASIC_LATIN_LAST = 0x7e;

/** Narrow no-break space, the thousands separator of the French number format. */
export const NARROW_NO_BREAK_SPACE = 0x202f;

/** Minus sign, written before every negative number. */
const MINUS_SIGN = 0x2212;

/**
 * @typedef {object} CharacterGroup
 * @property {string} name - What the characters are for.
 * @property {number[]} codePoints - Their Unicode code points.
 */

/**
 * The characters that every font file holds, as the design system lists them (Typographie) and
 * issue #107 repeats: Basic Latin, the letters of French with their accents and ligatures, the
 * thousands separator and the minus sign of the number format, and the signs of the keys and the
 * copy. The subset of `subset-fonts.mjs` keeps them, and `fonts.spec.mjs` checks each file.
 *
 * @type {readonly CharacterGroup[]}
 */
export const REQUIRED_CHARACTER_GROUPS = Object.freeze([
  {
    name: 'Basic Latin',
    codePoints: rangeOfCodePoints({ first: BASIC_LATIN_FIRST, last: BASIC_LATIN_LAST })
  },
  {
    name: 'French letters',
    codePoints: codePointsOf('àâäçéèêëîïôöùûüÿœæÀÂÄÇÉÈÊËÎÏÔÖÙÛÜŸŒÆ')
  },
  {
    name: 'Number format',
    codePoints: [NARROW_NO_BREAK_SPACE, MINUS_SIGN]
  },
  {
    name: 'Signs of the keys and the copy',
    codePoints: codePointsOf('×÷±…’«»·')
  }
]);

/**
 * Required characters that a family does not have at all, so its subset cannot hold them either:
 * the browser draws them with the next font of the stack. Each one is a deviation: J26 of the
 * journal of `docs/design/refonte-neon/ECARTS.md` for the narrow no-break space, and a new one in
 * `docs/deviations/<KEY>.md` of the ticket that adds it.
 *
 * @type {Readonly<Record<string, readonly number[]>>}
 */
export const MISSING_CHARACTERS_BY_FAMILY = Object.freeze({
  'Chakra Petch': [NARROW_NO_BREAK_SPACE],
  Sora: [NARROW_NO_BREAK_SPACE],
  'JetBrains Mono': [NARROW_NO_BREAK_SPACE]
});

/**
 * Gives the code points of every required character, without duplicates, in ascending order.
 *
 * @returns {number[]} The code points of {@link REQUIRED_CHARACTER_GROUPS}.
 */
export const getRequiredCodePoints = () =>
  [...new Set(REQUIRED_CHARACTER_GROUPS.flatMap(group => group.codePoints))].sort(
    (first, second) => first - second
  );
