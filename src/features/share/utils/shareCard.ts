import {
  CUT_TEXT_MARK,
  HEX_ALPHA_PATTERN,
  HEX_COLOR_PATTERN,
  ICON_BOX_SIZE,
  NOTE_ICON_PATH,
  SHARE_CARD_BRAND,
  SHARE_CARD_RESULT_GLOW_ALPHA,
  SHARE_CARD_SIZES
} from './constants';
import { drawLogoMark, type LogoMarkContext } from './logoMark';

/** The tokens of the design system that the card reads, as CSS gives them. */
export interface ShareCardTokens {
  /** Background of the card and tile of the sign of the logo, `bg-000`. */
  background: string;
  /** Border of the tile of the sign of the logo, `line`. */
  line: string;
  /** Text of the result and the name of the app, `ink`. */
  ink: string;
  /** Text of the expression, `ink-muted`. */
  inkMuted: string;
  /** Address of the site, `ink-faint`. */
  inkFaint: string;
  /** Note, glow of the result and bars of the sign of the logo, `neon-amber`. */
  amber: string;
  /** Font of the result and the name of the app, `font-display`. */
  displayFont: string;
  /** Font of the note, `font-sans`. */
  sansFont: string;
  /** Font of the expression and the address, `font-mono`. */
  monoFont: string;
  /** Font weight of the name of the app, `fw-title`. */
  titleWeight: string;
  /** Font weight of the result, `fw-result-xl`. */
  resultWeight: string;
  /** Font size of the result, `fs-result-xl`, before a long result gets smaller. */
  resultSize: number;
  /** Line height of the result, `lh-result-xl`, in proportion for a smaller result. */
  resultLineHeight: number;
  /** Letter spacing of the name of the app, as the logo of the page has it, `ls-logo`. */
  logoLetterSpacing: string;
  /** Font size of the expression, `fs-expr`. */
  exprSize: number;
  /** Line height of the expression, `lh-expr`. */
  exprLineHeight: number;
  /** Font size of the note and of the name of the app, `fs-label`. */
  labelSize: number;
  /** Font weight of the note, `fw-label`. */
  labelWeight: string;
  /** Line height of the note and of the name of the app, `lh-label`. */
  labelLineHeight: number;
  /**
   * Font size of a result of the history, `fs-history-result`, which the result of the card takes
   * when `fs-result-xl` is missing from the styles.
   */
  historyResultSize: number;
  /** Font size of the address, `fs-mono-sm`. */
  monoSmallSize: number;
  /** Side of the icon of the note, `icon-sm`. */
  iconSize: number;
  /** Width of the stroke of the icon of the note, `icon-stroke`. */
  iconStroke: number;
  /** Gap between the lines of the card, `space-1`. */
  lineGap: number;
  /** Side of the sign of the logo, `logo-mark-sm`. */
  logoMarkSize: number;
  /** Gap after the sign of the logo, and before a text beside the address, `space-2`. */
  brandGap: number;
  /** Padding of the card at the top and bottom, `space-5`. */
  paddingBlock: number;
  /** Padding of the card on the sides, `space-6`. */
  paddingInline: number;
}

/** Reads the custom properties of CSS of one computed style. */
interface TokenReader {
  /** Reads a custom property as text, trimmed. */
  text: (name: string) => string;
  /** Reads a custom property in pixels, 0 when it is not a number. */
  pixels: (name: string) => number;
}

/** Builds the reader of the custom properties of a computed style. */
const createTokenReader = (style: Pick<CSSStyleDeclaration, 'getPropertyValue'>): TokenReader => {
  const text = (name: string) => style.getPropertyValue(name).trim();

  const pixels = (name: string) => {
    const value = Number.parseFloat(text(name));

    return Number.isFinite(value) ? value : 0;
  };

  return { text, pixels };
};

/**
 * Reads the tokens that the card draws with from the styles of the page, so that the canvas
 * follows `tokens.css` as the rest of the page does.
 *
 * @param style - Computed style of the root of the page, as `getComputedStyle` gives it.
 * @returns The tokens; a token missing from the styles gives `''` or 0.
 */
export const readShareCardTokens = (
  style: Pick<CSSStyleDeclaration, 'getPropertyValue'>
): ShareCardTokens => {
  const { text, pixels } = createTokenReader(style);

  return {
    background: text('--bg-000'),
    line: text('--line'),
    ink: text('--ink'),
    inkMuted: text('--ink-muted'),
    inkFaint: text('--ink-faint'),
    amber: text('--neon-amber'),
    displayFont: text('--font-display'),
    sansFont: text('--font-sans'),
    monoFont: text('--font-mono'),
    logoLetterSpacing: text('--ls-logo'),
    titleWeight: text('--fw-title'),
    resultWeight: text('--fw-result-xl'),
    resultSize: pixels('--fs-result-xl'),
    resultLineHeight: pixels('--lh-result-xl'),
    exprSize: pixels('--fs-expr'),
    exprLineHeight: pixels('--lh-expr'),
    labelSize: pixels('--fs-label'),
    labelWeight: text('--fw-label'),
    labelLineHeight: pixels('--lh-label'),
    historyResultSize: pixels('--fs-history-result'),
    monoSmallSize: pixels('--fs-mono-sm'),
    iconSize: pixels('--icon-sm'),
    iconStroke: pixels('--icon-stroke'),
    lineGap: pixels('--space-1'),
    logoMarkSize: pixels('--logo-mark-sm'),
    brandGap: pixels('--space-2'),
    paddingBlock: pixels('--space-5'),
    paddingInline: pixels('--space-6')
  };
};

/**
 * The fonts that the card draws with, as `document.fonts.load` takes them, so that the canvas
 * waits for them rather than drawing with a fallback font.
 *
 * @param tokens - Tokens of the card.
 * @returns One CSS font per face of the card.
 */
export const getShareCardFonts = (tokens: ShareCardTokens): string[] => [
  `${tokens.titleWeight} ${tokens.labelSize}px ${tokens.displayFont}`,
  `${tokens.resultWeight} ${tokens.resultSize}px ${tokens.displayFont}`,
  `${tokens.exprSize}px ${tokens.monoFont}`,
  `${tokens.labelWeight} ${tokens.labelSize}px ${tokens.sansFont}`
];

/** The part of a 2D context of a canvas that the card uses. */
export type ShareCardContext = LogoMarkContext &
  Pick<
    CanvasRenderingContext2D,
    | 'beginPath'
    | 'fill'
    | 'fillRect'
    | 'fillText'
    | 'measureText'
    | 'restore'
    | 'save'
    | 'scale'
    | 'stroke'
    | 'translate'
    | 'fillStyle'
    | 'font'
    | 'lineCap'
    | 'lineJoin'
    | 'lineWidth'
    | 'shadowBlur'
    | 'shadowColor'
    | 'strokeStyle'
    | 'textAlign'
    | 'textBaseline'
  > &
  Partial<Pick<CanvasRenderingContext2D, 'letterSpacing'>>;

/** Parameters of {@link fitText}. */
interface FitTextParams {
  /** Context of the canvas, with the font of the text set. */
  context: Pick<CanvasRenderingContext2D, 'measureText'>;
  /** Text to fit. */
  text: string;
  /** Widest the text may be, in the units of the context. */
  maxWidth: number;
  /** Which end of a text too wide gives way to « … ». */
  cut: 'start' | 'end';
}

/**
 * Cuts a text too wide for its place at one end, which « … » replaces: the start of a long
 * expression, so that the operands next to the result stay, the end of a long note.
 *
 * @returns The text, whole when it fits, never cut inside a character.
 * @example fitText({ context, text: '1 + 2 + … + 99', maxWidth: 80, cut: 'start' }) // '… + 99'
 */
export const fitText = ({ context, text, maxWidth, cut }: FitTextParams): string => {
  const fits = (candidate: string) => context.measureText(candidate).width <= maxWidth;

  if (fits(text)) {
    return text;
  }

  const characters = Array.from(text);

  while (characters.length > 0) {
    if (cut === 'start') {
      characters.shift();
    } else {
      characters.pop();
    }

    const kept = characters.join('').trim();
    const candidate = cut === 'start' ? `${CUT_TEXT_MARK}${kept}` : `${kept}${CUT_TEXT_MARK}`;

    if (fits(candidate)) {
      return candidate;
    }
  }

  return '';
};

/** Parameters of {@link withHexAlpha}. */
interface WithHexAlphaParams {
  /** A color of CSS, such as a token. */
  color: string;
  /** Two hexadecimal digits of alpha, such as `55`. */
  alpha: string;
}

/**
 * Gives a color `#rrggbb` the alpha of its last two digits, as the Share mockup writes its glows.
 *
 * @returns The color `#rrggbbaa`; any other color, unchanged, so that its glow stays opaque rather
 *   than lost to a color that CSS cannot read.
 */
export const withHexAlpha = ({ color, alpha }: WithHexAlphaParams): string => {
  const isSixDigitHex = HEX_COLOR_PATTERN.test(color);
  const isAlpha = HEX_ALPHA_PATTERN.test(alpha);

  return isSixDigitHex && isAlpha ? `${color}${alpha}` : color;
};

/** Parameters of {@link getResultFontSize}. */
interface GetResultFontSizeParams {
  /** Context of the canvas. */
  context: ShareCardContext;
  /** Result, as the screen writes it. */
  result: string;
  /** Widest the result may be, in CSS pixels. */
  maxWidth: number;
  /** Tokens of the card. */
  tokens: ShareCardTokens;
}

/**
 * Gives the size of the result, `fs-result-xl`, or the whole size in pixels at which a result too
 * wide for the card fits it: a result is never cut, since a number without its first or last
 * characters reads as another number. `fs-history-result` stands in for an `fs-result-xl` missing
 * from the styles.
 *
 * @returns The font size, in CSS pixels, at least 1.
 */
export const getResultFontSize = ({
  context,
  result,
  maxWidth,
  tokens
}: GetResultFontSizeParams): number => {
  const resultFontSize = Math.max(tokens.resultSize, tokens.historyResultSize);

  context.font = `${tokens.resultWeight} ${resultFontSize}px ${tokens.displayFont}`;
  const width = context.measureText(result).width;

  if (width <= maxWidth) {
    return resultFontSize;
  }

  return Math.max(1, Math.floor((resultFontSize * maxWidth) / width));
};

/** Parameters of {@link getResultLineHeight}. */
interface GetResultLineHeightParams {
  /** Size of the result, as {@link getResultFontSize} gives it. */
  fontSize: number;
  /** Tokens of the card. */
  tokens: ShareCardTokens;
}

/**
 * Gives the line height of the result: `lh-result-xl`, in proportion for a result made smaller. A
 * missing `fs-result-xl` keeps `lh-result-xl` rather than dividing by 0.
 *
 * @returns The line height, in CSS pixels.
 * @example getResultLineHeight({ fontSize: 32, tokens }) // 34, with result-xl in 64px on 68px
 */
export const getResultLineHeight = ({ fontSize, tokens }: GetResultLineHeightParams): number => {
  const hasFullSize = tokens.resultSize > 0;

  if (!hasFullSize) {
    return tokens.resultLineHeight;
  }

  return (tokens.resultLineHeight * fontSize) / tokens.resultSize;
};

/** What the card shows. */
export interface ShareCardContent {
  /** Expression, as the screen writes it, `=` included. */
  expression: string;
  /** Result, as the screen writes it. */
  result: string;
  /** Note, left out when empty. */
  note?: string;
  /** Address of the site, such as `calculator.issoufi.fr`. */
  host: string;
}

/** Parameters of {@link drawShareCard}. */
export interface DrawShareCardParams {
  /** Context of the canvas to draw on. */
  context: ShareCardContext;
  /** Width of the canvas, in its own pixels. */
  width: number;
  /** Height of the canvas, in its own pixels. */
  height: number;
  /** How many pixels of the canvas make a CSS pixel of the card. */
  scale: number;
  /** What the card shows. */
  content: ShareCardContent;
  /** Tokens of the design system. */
  tokens: ShareCardTokens;
  /**
   * Builds the path of an icon, `Path2D` in a browser; without it, the note goes without its icon.
   */
  createPath?: (path: string) => Path2D;
}

/** Parameters of the parts of {@link drawShareCard}, in CSS pixels of the card. */
interface DrawBrandParams {
  /** Context of the canvas, scaled to CSS pixels of the card. */
  context: ShareCardContext;
  /** Tokens of the card. */
  tokens: ShareCardTokens;
}

/** Parameters of {@link getLineBaseline}. */
interface GetLineBaselineParams {
  /** Context of the canvas, with the font of the line set. */
  context: ShareCardContext;
  /** Text of the line. */
  text: string;
  /** Top of the line, in CSS pixels of the card. */
  lineTop: number;
  /** Height of the line, as its `line-height` in CSS. */
  lineHeight: number;
}

/** Where to draw a line of text, and the `textBaseline` to draw it with. */
interface LineBaseline {
  /** Vertical place of the baseline, in CSS pixels of the card. */
  y: number;
  /** Baseline that `y` gives. */
  baseline: CanvasTextBaseline;
}

/**
 * Places a line of text as CSS places it in its line box: the ascent and the descent of its font
 * centered in the line, the text on its alphabetic baseline. A `middle` baseline would center the
 * em square instead, a few pixels away depending on the font: 5px higher for the result in Chakra
 * Petch. Without the metrics of the font, in an older browser, the text takes the middle of the
 * line.
 *
 * @returns The baseline of the line.
 */
export const getLineBaseline = ({
  context,
  text,
  lineTop,
  lineHeight
}: GetLineBaselineParams): LineBaseline => {
  context.textBaseline = 'alphabetic';
  const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } =
    context.measureText(text);
  const hasFontMetrics = Number.isFinite(ascent) && Number.isFinite(descent);

  if (!hasFontMetrics) {
    return { y: lineTop + lineHeight / 2, baseline: 'middle' };
  }

  return { y: lineTop + (lineHeight - ascent - descent) / 2 + ascent, baseline: 'alphabetic' };
};

/** Parameters of {@link fillLine}. */
interface FillLineParams extends GetLineBaselineParams {
  /** Horizontal place of the text, as `textAlign` reads it. */
  x: number;
}

/** Draws a line of text in its line box, as CSS does (see {@link getLineBaseline}). */
const fillLine = ({ context, text, x, lineTop, lineHeight }: FillLineParams) => {
  const { y, baseline } = getLineBaseline({ context, text, lineTop, lineHeight });

  context.textBaseline = baseline;
  context.fillText(text, x, y);
};

/**
 * Draws the sign of the logo, without its sparks, and the name of the app at the top left, as the
 * Share mockup does: the sign in `logo-mark-sm`, centered on the line of the name, `space-2` before
 * it.
 */
const drawBrand = ({ context, tokens }: DrawBrandParams) => {
  const centerY = tokens.paddingBlock + tokens.labelLineHeight / 2;

  drawLogoMark({
    context,
    left: tokens.paddingInline,
    top: centerY - tokens.logoMarkSize / 2,
    size: tokens.logoMarkSize,
    colors: { tile: tokens.background, border: tokens.line, bars: tokens.amber }
  });

  context.save();
  context.fillStyle = tokens.ink;
  context.font = `${tokens.titleWeight} ${tokens.labelSize}px ${tokens.displayFont}`;
  context.letterSpacing = tokens.logoLetterSpacing;
  context.textAlign = 'left';
  fillLine({
    context,
    text: SHARE_CARD_BRAND,
    x: tokens.paddingInline + tokens.logoMarkSize + tokens.brandGap,
    lineTop: tokens.paddingBlock,
    lineHeight: tokens.labelLineHeight
  });
  context.restore();
};

/**
 * Draws the card of a shared calculation on a canvas, as the Share mockup draws it: on `bg-000`,
 * the sign of the logo and the name of the app at the top left, the address of the site at the bottom left,
 * and, aligned on the right from the bottom, the note in amber with its icon, the result in
 * `result-xl` with an amber glow, and the expression above it. The card keeps its layout at any
 * size, anchored to its corners, so that the dialog and the image of 1,200 × 630 draw the same
 * card. A long expression loses its start, a long note its end, and a long result gets smaller.
 * Without a note, the result shares the line of the address when it fits to its right at its size,
 * and goes a line above it otherwise, where a note would put it, so that it never covers the
 * address.
 *
 * @param params - The canvas, its scale, what the card shows and the tokens.
 */
export const drawShareCard = ({
  context,
  width,
  height,
  scale,
  content,
  tokens,
  createPath
}: DrawShareCardParams): void => {
  const cardWidth = width / scale;
  const cardHeight = height / scale;
  const right = cardWidth - tokens.paddingInline;
  const textWidth = cardWidth - 2 * tokens.paddingInline;
  let bottom = cardHeight - tokens.paddingBlock;

  context.save();
  context.scale(scale, scale);
  context.fillStyle = tokens.background;
  context.fillRect(0, 0, cardWidth, cardHeight);
  drawBrand({ context, tokens });

  context.font = `${tokens.monoSmallSize}px ${tokens.monoFont}`;
  context.fillStyle = tokens.inkFaint;
  context.textAlign = 'left';
  context.textBaseline = 'bottom';
  context.fillText(content.host, tokens.paddingInline, bottom);
  const hostWidth = context.measureText(content.host).width;
  // A text that shares its line with the address stops a gap before it.
  const roomBesideAddress = textWidth - hostWidth - tokens.brandGap;
  // The line of the address and the note, which the result and the expression go above.
  const addressLineStep = tokens.labelLineHeight + tokens.lineGap;

  context.textAlign = 'right';

  if (content.note) {
    const iconSpace = createPath ? tokens.iconSize + tokens.lineGap : 0;
    const noteWidth = roomBesideAddress - iconSpace;

    context.font = `${tokens.labelWeight} ${tokens.labelSize}px ${tokens.sansFont}`;
    context.fillStyle = tokens.amber;
    const note = fitText({ context, text: content.note, maxWidth: noteWidth, cut: 'end' });
    const noteCenterY = bottom - tokens.labelLineHeight / 2;

    fillLine({
      context,
      text: note,
      x: right,
      lineTop: bottom - tokens.labelLineHeight,
      lineHeight: tokens.labelLineHeight
    });

    if (createPath) {
      const iconLeft = right - context.measureText(note).width - iconSpace;

      context.save();
      context.translate(iconLeft, noteCenterY - tokens.iconSize / 2);
      context.scale(tokens.iconSize / ICON_BOX_SIZE, tokens.iconSize / ICON_BOX_SIZE);
      context.strokeStyle = tokens.amber;
      context.lineWidth = (tokens.iconStroke * ICON_BOX_SIZE) / tokens.iconSize;
      context.lineCap = 'round';
      context.lineJoin = 'round';
      context.stroke(createPath(NOTE_ICON_PATH));
      context.restore();
    }

    bottom -= addressLineStep;
  }

  const resultFontSize = getResultFontSize({
    context,
    result: content.result,
    maxWidth: textWidth,
    tokens
  });
  const resultLine = getResultLineHeight({ fontSize: resultFontSize, tokens });
  const { resultGlow } = SHARE_CARD_SIZES;

  context.font = `${tokens.resultWeight} ${resultFontSize}px ${tokens.displayFont}`;
  const hasAddress = hostWidth > 0;
  const isOnAddressLine = !content.note && hasAddress;
  const isWiderThanRoom = context.measureText(content.result).width > roomBesideAddress;

  // A result too wide for the room right of the address goes a line above it, as with a note.
  if (isOnAddressLine && isWiderThanRoom) {
    bottom -= addressLineStep;
  }

  context.save();
  context.fillStyle = tokens.ink;
  context.shadowColor = withHexAlpha({ color: tokens.amber, alpha: SHARE_CARD_RESULT_GLOW_ALPHA });
  context.shadowBlur = resultGlow;
  fillLine({
    context,
    text: content.result,
    x: right,
    lineTop: bottom - resultLine,
    lineHeight: resultLine
  });
  context.restore();
  bottom -= resultLine + tokens.lineGap;

  context.font = `${tokens.exprSize}px ${tokens.monoFont}`;
  context.fillStyle = tokens.inkMuted;
  context.textAlign = 'right';
  fillLine({
    context,
    text: fitText({ context, text: content.expression, maxWidth: textWidth, cut: 'start' }),
    x: right,
    lineTop: bottom - tokens.exprLineHeight,
    lineHeight: tokens.exprLineHeight
  });
  context.restore();
};
