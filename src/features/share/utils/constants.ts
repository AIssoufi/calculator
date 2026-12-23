import { OPERATORS } from '../../calculator/constants';
import type { Operator } from '../../calculator/types';
import type { LogoMarkRect } from './types';

/**
 * Longest code of a calculation that a link carries, in characters: about 60 terms of long numbers,
 * well past any calculation typed by hand, and short enough for any address bar. A longer code is
 * refused when a link opens, and never written.
 */
export const MAX_CALCULATION_CODE_LENGTH = 1000;

/** Sign of a number `%` was applied to, in the code of a calculation. */
export const PERCENT_CODE = '%';

/**
 * Escape of {@link PERCENT_CODE} in the address, `%25`: the only character of a code that a link
 * escapes, since `+`, `-`, `x`, `/`, `.`, `e`, `~`, `!` and the digits are allowed in a query.
 */
export const ESCAPED_PERCENT_CODE = encodeURIComponent(PERCENT_CODE);

/** How the code of a calculation writes each operator: `x` for ×, which a link never escapes. */
export const OPERATOR_CODES: Readonly<Record<Operator, string>> = Object.freeze({
  [OPERATORS.ADD]: '+',
  [OPERATORS.SUBTRACT]: '-',
  [OPERATORS.MULTIPLY]: 'x',
  [OPERATORS.DIVIDE]: '/'
});

/** The operators of the calculator, by the character the code of a calculation writes them with. */
export const CODED_OPERATORS: ReadonlyMap<string, Operator> = new Map(
  Object.entries(OPERATOR_CODES).map(([operator, code]) => [code, operator as Operator])
);

/**
 * Mark of a rounded number in the code of a calculation, before the number, as in
 * `~100000000x1000`: the number is rounded, though its writing alone reads as exact (#182).
 */
export const ROUNDED_MARK = '~';

/**
 * Mark of an exact number in the code of a calculation, before the number, as in
 * `!1234567890123456+1`: the number is exact, though its writing alone reads as rounded (#182).
 */
export const EXACT_MARK = '!';

/** Whether a number is rounded, by the mark that comes before it in the code of a calculation. */
export const ROUNDED_BY_MARK: ReadonlyMap<string, boolean> = new Map([
  [ROUNDED_MARK, true],
  [EXACT_MARK, false]
]);

/** The rounded mark of a number, `~` or `!`, which a code writes only when it is needed. */
const MARK_SOURCE = `[${ROUNDED_MARK}${EXACT_MARK}]`;

/**
 * A number of a code, as the engine writes it: an optional `-`, an integer part without a leading
 * zero, an optional decimal part, possibly empty (`0.`), and an optional exponent (`1.5e+16`).
 */
const NUMBER_SOURCE = String.raw`-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:e[+-][0-9]+)?`;

/** An operand of a code: an optional mark, a number, then `%` when the percent applies to it. */
const OPERAND_SOURCE = `${MARK_SOURCE}?${NUMBER_SOURCE}${PERCENT_CODE}?`;

/** An operator of a code: `+`, `-`, `x` or `/`. */
const OPERATOR_SOURCE = '[-+x/]';

/**
 * A whole code of a calculation: operands joined by operators, at least one operator, so that the
 * calculation has a result to record, as the history requires (M5).
 */
export const CALCULATION_CODE_PATTERN = new RegExp(
  `^${OPERAND_SOURCE}(?:${OPERATOR_SOURCE}${OPERAND_SOURCE})+$`
);

/**
 * A term of a valid code, with its groups: the rounded mark of the number, if any, the number,
 * `%` when the percent applies to it, and the operator that follows it, if any.
 */
export const CODED_TERM_PATTERN = new RegExp(
  `(?<mark>${MARK_SOURCE}?)(?<number>${NUMBER_SOURCE})(?<percent>${PERCENT_CODE}?)` +
    `(?<operator>${OPERATOR_SOURCE})?`,
  'g'
);

/**
 * What a `+` of the address becomes once decoded, a space, as a form decoder reads it: in a code,
 * it stands for `+`.
 */
export const DECODED_PLUS = ' ';

/** Characters that change the direction of the text around them, which a note never keeps. */
export const BIDI_CONTROL_PATTERN = /\p{Bidi_Control}/gu;

/** A run of spaces, line breaks or control characters, which a note keeps as one space. */
export const SPACE_RUN_PATTERN = /[\s\p{Cc}]+/gu;

/**
 * Outline of `sticky-note`, the icon before the note on the image of a calculation: a canvas draws a
 * path, never the symbol `note-icon` of `index.html`, which holds the same outline for the page.
 */
export const NOTE_ICON_PATH =
  'M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8ZM15 3v4a2 2 0 0 0 2 2h4';

/** What separates the calculation from its note in the copied text, as in `= 150 · TVA` (M6). */
export const SHARE_TEXT_NOTE_SEPARATOR = ' · ';

/** Start of the name of the downloaded image, as in `calcul-150.png` (M6). */
export const IMAGE_FILE_PREFIX = 'calcul';

/** What joins the start of the name of the image to its result. */
export const IMAGE_FILE_RESULT_SEPARATOR = '-';

/** Extension of the downloaded image, a PNG (M6). */
export const IMAGE_FILE_EXTENSION = '.png';

/**
 * Size of the downloaded image, in pixels, the size of a link preview (M6): the card of the dialog
 * keeps its layout, anchored to its corners, at this size.
 */
export const SHARE_IMAGE_SIZE = Object.freeze({ width: 1200, height: 630 });

/**
 * Width of the card of the dialog in the Share mockup, in CSS pixels: the image draws the card at
 * the scale that makes this width {@link SHARE_IMAGE_SIZE}'s.
 */
export const SHARE_CARD_DRAWN_WIDTH = 512;

/** Type of the downloaded image. */
export const SHARE_IMAGE_TYPE = 'image/png';

/** Name of the app at the top left of the card, after the sign of the logo (Share mockup). */
export const SHARE_CARD_BRAND = 'Calculatrice';

/**
 * Sizes of the card that no token gives, in CSS pixels, from the Share mockup (journal J112): the
 * amber glow of the result, 24px. The sign of the logo, the name and the result take
 * logo-mark-sm, fs-label and result-xl (Q61), which the card reads with the other tokens.
 */
export const SHARE_CARD_SIZES = Object.freeze({
  resultGlow: 24
});

/**
 * Side of the square the sign of the logo is drawn in, its viewBox of 64 in the « Logo » section
 * of the design system README, which the symbol `logo-mark` of `index.html` writes as it is.
 */
export const LOGO_MARK_BOX_SIZE = 64;

/** The dark tile of the sign of the logo, behind the bars, in the square of its viewBox. */
export const LOGO_MARK_TILE: Readonly<LogoMarkRect> = Object.freeze({
  x: 1,
  y: 1,
  width: 62,
  height: 62,
  radius: 15
});

/** Width of the border of the tile, in CSS pixels whatever the size of the sign. */
export const LOGO_MARK_TILE_BORDER_WIDTH = 1;

/** The two amber bars of the = of the sign, the top one first, in the square of its viewBox. */
export const LOGO_MARK_BARS: readonly Readonly<LogoMarkRect>[] = Object.freeze([
  Object.freeze({ x: 15, y: 22, width: 34, height: 7, radius: 3.5 }),
  Object.freeze({ x: 15, y: 35, width: 34, height: 7, radius: 3.5 })
]);

/**
 * Alpha of the amber glow of the result of the card, `55` of 255 in the Share mockup, as the two
 * hexadecimal digits that end a color `#rrggbb`.
 */
export const SHARE_CARD_RESULT_GLOW_ALPHA = '55';

/**
 * A color of six hexadecimal digits, `#rrggbb`, to which {@link SHARE_CARD_RESULT_GLOW_ALPHA} adds
 * its alpha.
 */
export const HEX_COLOR_PATTERN = /^#[\da-f]{6}$/i;

/** Two hexadecimal digits of alpha. */
export const HEX_ALPHA_PATTERN = /^[\da-f]{2}$/i;

/** What replaces the cut part of a text too long for the card. */
export const CUT_TEXT_MARK = '…';

/** Side of the box of an icon path, from its `viewBox` (Lucide). */
export const ICON_BOX_SIZE = 24;

/**
 * `link`: the label of the card of a shared calculation, as the Shared mockup draws it, and
 * « Copier le lien » of the Share dialog, as the Share mockup draws it.
 */
export const LINK_ICON_PATH =
  'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71';
