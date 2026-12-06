/** Displayed characters, spaces included, up to which the result keeps `result-xl` (Q24). */
export const LARGE_RESULT_MAX_LENGTH = 9;

/** Class of the screen of the design system. */
export const SCREEN_CLASS = 'e-screen';

/** Class of the screen that shows an error. */
export const SCREEN_ERROR_CLASS = 'is-error';

/**
 * Class of the text of the expression, inside its line: the line keeps the end of a long
 * expression and puts an ellipsis before it (question Q34).
 */
export const EXPRESSION_TEXT_CLASS = 'e-screen__expr-text';

/** Class of the result of the screen. */
export const RESULT_CLASS = 'e-screen__result';

/** Class of a result beyond {@link LARGE_RESULT_MAX_LENGTH} characters, in `result-md`. */
export const MEDIUM_RESULT_CLASS = 'e-screen__result--md';

/**
 * Custom property that gives the stylesheet the width of the result in em, from which it steps the
 * font size down when the result does not fit the screen.
 */
export const RESULT_WIDTH_PROPERTY = '--result-width';

/**
 * Advance widths, in em, of the characters of a result in Chakra Petch 500, the weight of
 * `result-xl` and `result-md`, read from the `hmtx` table of
 * `public/fonts/chakra-petch/chakra-petch-500.woff2`. The narrow no-break space U+202F, which no
 * family of the site has (journal J26), comes from the fallback font: it takes a third of an em,
 * more than it does in common fallback fonts.
 */
export const RESULT_GLYPH_WIDTHS: Readonly<Record<string, number>> = Object.freeze({
  '0': 0.636,
  '1': 0.366,
  '2': 0.558,
  '3': 0.587,
  '4': 0.563,
  '5': 0.59,
  '6': 0.606,
  '7': 0.506,
  '8': 0.622,
  '9': 0.611,
  ',': 0.217,
  e: 0.568,
  '+': 0.548,
  '\u2212': 0.548,
  '\u202F': 0.334
});

/** Width, in em, of a character missing from {@link RESULT_GLYPH_WIDTHS}: the widest digit, `0`. */
export const UNKNOWN_GLYPH_WIDTH = RESULT_GLYPH_WIDTHS['0'];

/**
 * Smallest width given to the stylesheet, in em, so that a short or empty result never divides the
 * width of the screen by 0.
 */
export const MIN_RESULT_WIDTH = 1;

/** Decimals kept in the width given to the stylesheet. */
export const RESULT_WIDTH_DECIMALS = 3;
