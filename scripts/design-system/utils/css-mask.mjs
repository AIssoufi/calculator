// Blanks out the parts of a stylesheet that hold text rather than values, so that the check reads
// only the values, at their own positions.
import {
  COMMENT_END,
  COMMENT_START,
  ESCAPE,
  NAME_CHARACTER_PATTERN,
  QUOTE_LENGTH,
  QUOTES,
  URL_END,
  URL_OPENING
} from './constants.mjs';
import { blank } from './positions.mjs';
/**
 * A part of a stylesheet, masked, and the position where it ends.
 *
 * @typedef {object} MaskedPart
 * @property {string} masked - The part, masked, of the same length as in the stylesheet.
 * @property {number} end - Position after the part in the stylesheet.
 */

/**
 * Finds where a string that starts at a quote ends, after its closing quote.
 *
 * @param {{ css: string, start: number }} params - The stylesheet and the position of the quote.
 * @returns {{ end: number, isClosed: boolean }} The position after the closing quote, or the end
 * of the text when the string has no closing quote.
 */
const findStringEnd = ({ css, start }) => {
  const quote = css[start];

  for (let index = start + QUOTE_LENGTH; index < css.length; index += 1) {
    if (css[index] === ESCAPE) {
      index += ESCAPE.length;
    } else if (css[index] === quote) {
      return { end: index + QUOTE_LENGTH, isClosed: true };
    }
  }

  return { end: css.length, isClosed: false };
};

/**
 * Finds where the arguments of a `url(` function end, a quoted argument skipped as a whole.
 *
 * @param {{ css: string, start: number }} params - The stylesheet and the position of `url(`.
 * @returns {number} The position of its closing parenthesis, or the end of the text.
 */
const findUrlEnd = ({ css, start }) => {
  const isUrlEnd = position => position >= css.length || css[position] === URL_END;
  let index = start + URL_OPENING.length;

  while (!isUrlEnd(index)) {
    index = QUOTES.includes(css[index]) ? findStringEnd({ css, start: index }).end : index + 1;
  }

  return Math.min(index, css.length);
};

/**
 * Masks a comment, up to its end or to the end of the stylesheet.
 *
 * @param {{ css: string, start: number }} params - The stylesheet and the position of `/*`.
 * @returns {MaskedPart} The comment, blanked out.
 */
const maskComment = ({ css, start }) => {
  const endIndex = css.indexOf(COMMENT_END, start + COMMENT_START.length);
  const end = endIndex === -1 ? css.length : endIndex + COMMENT_END.length;

  return { masked: blank(css.slice(start, end)), end };
};

/**
 * Masks the content of a string, its quotes kept.
 *
 * @param {{ css: string, start: number }} params - The stylesheet and the position of the quote.
 * @returns {MaskedPart} The string, its content blanked out.
 */
const maskString = ({ css, start }) => {
  const { end, isClosed } = findStringEnd({ css, start });
  const contentStart = start + QUOTE_LENGTH;
  const contentEnd = isClosed ? end - QUOTE_LENGTH : end;
  const content = blank(css.slice(contentStart, contentEnd));

  return { masked: css[start] + content + css.slice(contentEnd, end), end };
};

/**
 * Masks the arguments of a `url(` function, its name kept.
 *
 * @param {{ css: string, start: number }} params - The stylesheet and the position of `url(`.
 * @returns {MaskedPart} The function, its arguments blanked out.
 */
const maskUrl = ({ css, start }) => {
  const end = findUrlEnd({ css, start });
  const argumentsStart = start + URL_OPENING.length;

  return { masked: css.slice(start, argumentsStart) + blank(css.slice(argumentsStart, end)), end };
};

/**
 * Tells whether a `url(` function starts at a position: not a part of a longer name, such as
 * `my-url(`, and in any case.
 *
 * @param {{ css: string, index: number }} params - The stylesheet and the position.
 */
const startsUrl = ({ css, index }) => {
  const opening = css.slice(index, index + URL_OPENING.length).toLowerCase();
  const followsName = NAME_CHARACTER_PATTERN.test(css[index - 1] ?? '');

  return opening === URL_OPENING && !followsName;
};

/**
 * Gives the masker of the part that starts at a position, if any.
 *
 * @param {{ css: string, index: number }} params - The stylesheet and the position.
 * @returns {((params: { css: string, start: number }) => MaskedPart) | undefined} The masker of a
 * comment, a string or a `url()`; none for any other character.
 */
const findMasker = ({ css, index }) => {
  if (css.startsWith(COMMENT_START, index)) {
    return maskComment;
  }

  if (QUOTES.includes(css[index])) {
    return maskString;
  }

  return startsUrl({ css, index }) ? maskUrl : undefined;
};

/**
 * Blanks out the comments, the strings and the arguments of `url()` of a stylesheet, which hold
 * text rather than values: a file name or a quoted `#fff` is not a value. Every other character,
 * line breaks included, stays at its position.
 *
 * @param {string} css - The stylesheet.
 * @returns {string} The stylesheet, masked, of the same length.
 * @example
 * maskCss("a { background: url('x-12px.png'); }");
 * // "a { background: url(" + 12 spaces + "); }"
 */
export const maskCss = css => {
  let masked = '';
  let index = 0;

  while (index < css.length) {
    const masker = findMasker({ css, index });

    if (masker) {
      const part = masker({ css, start: index });

      masked += part.masked;
      index = part.end;
    } else {
      masked += css[index];
      index += 1;
    }
  }

  return masked;
};
