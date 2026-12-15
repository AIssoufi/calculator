import {
  LOGO_MARK_BARS,
  LOGO_MARK_BOX_SIZE,
  LOGO_MARK_TILE,
  LOGO_MARK_TILE_BORDER_WIDTH
} from './constants';
import type { LogoMarkRect } from './types';

/** The part of a 2D context of a canvas that traces a rounded rectangle. */
export type RoundedRectContext = Pick<CanvasRenderingContext2D, 'arcTo' | 'closePath' | 'moveTo'>;

/** The part of a 2D context of a canvas that draws the sign of the logo. */
export type LogoMarkContext = RoundedRectContext &
  Pick<
    CanvasRenderingContext2D,
    | 'beginPath'
    | 'fill'
    | 'restore'
    | 'save'
    | 'scale'
    | 'stroke'
    | 'translate'
    | 'fillStyle'
    | 'lineWidth'
    | 'strokeStyle'
  >;

/** Parameters of {@link traceRoundedRect}. */
interface TraceRoundedRectParams {
  /** Context of the canvas, whose current path receives the rectangle. */
  context: RoundedRectContext;
  /** The rectangle, its corners rounded to circles of its radius, as `rx` draws them in SVG. */
  rect: LogoMarkRect;
}

/**
 * Adds a rounded rectangle to the current path of a canvas, with `arcTo`, which every browser
 * draws, where `roundRect` is younger. A radius of half the height draws the ends of a pill.
 */
export const traceRoundedRect = ({ context, rect }: TraceRoundedRectParams): void => {
  const { x, y, width, height, radius } = rect;
  const right = x + width;
  const bottom = y + height;

  context.moveTo(x + radius, y);
  context.arcTo(right, y, right, bottom, radius);
  context.arcTo(right, bottom, x, bottom, radius);
  context.arcTo(x, bottom, x, y, radius);
  context.arcTo(x, y, right, y, radius);
  context.closePath();
};

/** The colors of the sign on a canvas, from the tokens of the drawing. */
export interface LogoMarkColors {
  /** The tile, `bg-000`. */
  tile: string;
  /** The border of the tile, `line`. */
  border: string;
  /** The two bars of the =, `neon-amber`. */
  bars: string;
}

/** Parameters of {@link drawLogoMark}. */
export interface DrawLogoMarkParams {
  /** Context of the canvas, in the units the place and the size are given in. */
  context: LogoMarkContext;
  /** Left edge of the sign. */
  left: number;
  /** Top edge of the sign. */
  top: number;
  /** Side of the sign, such as `logo-mark-sm`; nothing is drawn at 0, or without a number. */
  size: number;
  /** Colors of the tile, its border and the bars. */
  colors: LogoMarkColors;
}

/**
 * Draws the sign of the logo without its sparks, as the share card shows it below 24px (design
 * system README, section « Logo »): the dark tile with its border of 1 unit of the context, then
 * the two amber bars, the shapes of the symbol `logo-mark` of `index.html`.
 *
 * @example
 * drawLogoMark({ context, left: 24, top: 20, size: 18, colors: { tile, border, bars } });
 */
export const drawLogoMark = ({ context, left, top, size, colors }: DrawLogoMarkParams): void => {
  const hasSize = Number.isFinite(size) && size > 0;

  if (!hasSize) {
    return;
  }

  // Units of the context per unit of the viewBox of the sign.
  const scale = size / LOGO_MARK_BOX_SIZE;

  context.save();
  context.translate(left, top);
  context.scale(scale, scale);
  context.beginPath();
  traceRoundedRect({ context, rect: LOGO_MARK_TILE });
  context.fillStyle = colors.tile;
  context.fill();
  context.strokeStyle = colors.border;
  context.lineWidth = LOGO_MARK_TILE_BORDER_WIDTH / scale;
  context.stroke();
  context.fillStyle = colors.bars;

  for (const bar of LOGO_MARK_BARS) {
    context.beginPath();
    traceRoundedRect({ context, rect: bar });
    context.fill();
  }

  context.restore();
};
