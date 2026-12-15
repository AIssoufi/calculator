import type { ShareCardContext, ShareCardTokens } from './utils/shareCard';

/** Width of one character in the fake context, whatever its font, in its units. */
export const CHARACTER_WIDTH = 10;

/** A text drawn by the fake context, with the state it was drawn in. */
export interface DrawnText {
  /** The text drawn. */
  text: string;
  /** Horizontal place it was drawn at, in units of the context. */
  x: number;
  /** Vertical place it was drawn at, in units of the context. */
  y: number;
  /** Font of the context, as CSS writes it. */
  font: string;
  /** Color of the text. */
  fillStyle: string;
  /** Horizontal alignment on `x`. */
  textAlign: string;
  /** Vertical alignment on `y`. */
  textBaseline: string;
}

/** Ascent and descent of every font of the fake context, as a browser measures them. */
export interface FakeFontMetrics {
  /** Height of the font above the alphabetic baseline, `fontBoundingBoxAscent`. */
  ascent: number;
  /** Depth of the font under the alphabetic baseline, `fontBoundingBoxDescent`. */
  descent: number;
}

/**
 * Creates a 2D context that measures each character as {@link CHARACTER_WIDTH} and records the
 * texts it draws, since jsdom draws nothing on a canvas.
 *
 * @param fontMetrics - Ascent and descent that it gives every font; none, as an older browser.
 * @returns The context, and the texts, the `Path2D` paths it stroked and the scales it drew with.
 */
export const createFakeContext = (fontMetrics?: FakeFontMetrics) => {
  const texts: DrawnText[] = [];
  const strokedPaths: unknown[] = [];
  const scales: number[][] = [];
  const context = {
    fillStyle: '',
    font: '',
    lineCap: 'butt',
    lineJoin: 'miter',
    lineWidth: 1,
    shadowBlur: 0,
    shadowColor: '',
    strokeStyle: '',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    letterSpacing: '0px',
    arcTo: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    fillRect: vi.fn(),
    moveTo: vi.fn(),
    restore: vi.fn(),
    save: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn((x: number, y: number) => {
      scales.push([x, y]);
    }),
    stroke: vi.fn((path?: unknown) => {
      if (path !== undefined) {
        strokedPaths.push(path);
      }
    }),
    measureText: (text: string) => ({
      width: Array.from(text).length * CHARACTER_WIDTH,
      fontBoundingBoxAscent: fontMetrics?.ascent,
      fontBoundingBoxDescent: fontMetrics?.descent
    }),
    fillText(text: string, x: number, y: number) {
      texts.push({
        text,
        x,
        y,
        font: this.font,
        fillStyle: String(this.fillStyle),
        textAlign: this.textAlign,
        textBaseline: this.textBaseline
      });
    }
  };

  return { context: context as unknown as ShareCardContext, texts, strokedPaths, scales };
};

/** The tokens of `tokens.css`, as the card reads them. */
export const TEST_TOKENS: ShareCardTokens = {
  background: '#05060d',
  line: '#262b4d',
  ink: '#eef1ff',
  inkMuted: '#9aa0c3',
  inkFaint: '#7a80a6',
  amber: '#ffc83d',
  displayFont: '"Chakra Petch", "Sora", system-ui, sans-serif',
  sansFont: '"Sora", system-ui, sans-serif',
  monoFont: '"JetBrains Mono", ui-monospace, monospace',
  logoLetterSpacing: '0.04em',
  titleWeight: '600',
  resultWeight: '500',
  resultSize: 64,
  resultLineHeight: 68,
  exprSize: 15,
  exprLineHeight: 22,
  labelSize: 13,
  labelWeight: '500',
  labelLineHeight: 18,
  historyResultSize: 22,
  monoSmallSize: 12,
  iconSize: 16,
  iconStroke: 1.75,
  lineGap: 4,
  logoMarkSize: 18,
  brandGap: 8,
  paddingBlock: 20,
  paddingInline: 24
};

/** What the card of the Share mockup shows. */
export const VAT_CONTENT = {
  expression: '1 250 × 12 % =',
  result: '150',
  note: 'TVA facture Dupont',
  host: 'calculator.issoufi.fr'
};
