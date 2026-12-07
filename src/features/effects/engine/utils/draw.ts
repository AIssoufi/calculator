import type { Rect } from '../../types';
import { DOT, FULL_TURN, SWEEP, WAVE } from '../constants';
import type { DustMote, Particle, Sweep, Wave } from '../types';

/** What {@link drawDot} needs. */
interface DrawDotParams {
  /** Context of the canvas. */
  context: CanvasRenderingContext2D;
  /** The point: a particle or a mote of dust. */
  point: Pick<Particle | DustMote, 'x' | 'y' | 'size' | 'color'>;
  /** Its opacity. */
  alpha: number;
}

/** What {@link drawParticle} needs. */
interface DrawParticleParams {
  /** Context of the canvas. */
  context: CanvasRenderingContext2D;
  /** The particle. */
  particle: Particle;
}

/** What {@link drawWave} needs. */
interface DrawWaveParams {
  /** Context of the canvas. */
  context: CanvasRenderingContext2D;
  /** The wave. */
  wave: Wave;
  /** Its progress, from 0 at birth to 1 at the end of its life. */
  progress: number;
}

/** What {@link drawSweep} needs. */
interface DrawSweepParams {
  /** Context of the canvas. */
  context: CanvasRenderingContext2D;
  /** The sweep. */
  sweep: Sweep;
  /** Its progress, from 0 to 1. */
  progress: number;
  /** Color of the line and its glow, the amber of the tokens. */
  color: string;
}

/** What {@link getSweepBand} needs. */
interface GetSweepBandParams {
  /** The sweep. */
  sweep: Sweep;
  /** Length of the line that the sweep has crossed, in CSS pixels. */
  crossed: number;
  /** Thickness of the band across the line, in CSS pixels. */
  thickness: number;
}

/** What {@link clipOut} needs. */
interface ClipOutParams {
  /** Context of the canvas. */
  context: CanvasRenderingContext2D;
  /** Width of the canvas, in CSS pixels. */
  width: number;
  /** Height of the canvas, in CSS pixels. */
  height: number;
  /** Box to leave undrawn. */
  rect: Rect;
}

/** Draws a point of light: a bright dot inside a wider and fainter halo. */
export const drawDot = ({ context, point, alpha }: DrawDotParams): void => {
  context.fillStyle = point.color;
  context.globalAlpha = alpha * DOT.haloAlpha;
  context.beginPath();
  context.arc(point.x, point.y, point.size * DOT.haloScale, 0, FULL_TURN);
  context.fill();
  context.globalAlpha = alpha;
  context.beginPath();
  context.arc(point.x, point.y, point.size, 0, FULL_TURN);
  context.fill();
};

/** Draws a particle, faded by its age, with its streak when it has one. */
export const drawParticle = ({ context, particle }: DrawParticleParams): void => {
  const alpha = particle.life > 0 ? Math.max(0, 1 - particle.age / particle.life) : 0;

  if (particle.hasStreak) {
    context.globalAlpha = alpha * DOT.streakAlpha;
    context.strokeStyle = particle.color;
    context.lineWidth = particle.size;
    context.beginPath();
    context.moveTo(particle.x, particle.y);
    context.lineTo(
      particle.x - particle.vx * DOT.streakLength,
      particle.y - particle.vy * DOT.streakLength
    );
    context.stroke();
  }

  drawDot({ context, point: particle, alpha });
};

/** Draws a wave: a circle that fades as it grows. */
export const drawWave = ({ context, wave, progress }: DrawWaveParams): void => {
  context.globalAlpha = (1 - progress) * WAVE.alpha;
  context.strokeStyle = wave.color;
  context.lineWidth = WAVE.lineWidth;
  context.beginPath();
  context.arc(wave.x, wave.y, wave.radius, 0, FULL_TURN);
  context.stroke();
};

/**
 * Gives the box of a band of the sweep: along the line, as far as the sweep has crossed it, and
 * centered on the middle of the line across it.
 */
const getSweepBand = ({ sweep, crossed, thickness }: GetSweepBandParams): Rect => {
  const { rect, isVertical } = sweep;

  if (isVertical) {
    const middle = rect.x + rect.width / 2;

    return { x: middle - thickness / 2, y: rect.y, width: thickness, height: crossed };
  }

  const middle = rect.y + rect.height / 2;

  return { x: rect.x, y: middle - thickness / 2, width: crossed, height: thickness };
};

/**
 * Draws the sweep of `=`: a line that crosses the box from the left, or from the top when it is
 * vertical, in a fading glow.
 */
export const drawSweep = ({ context, sweep, progress, color }: DrawSweepParams): void => {
  const lineLength = sweep.isVertical ? sweep.rect.height : sweep.rect.width;
  const crossed = lineLength * Math.min(1, progress * SWEEP.crossingSpeed);
  const fillBand = ({ x, y, width, height }: Rect) => context.fillRect(x, y, width, height);

  context.fillStyle = color;
  context.globalAlpha = 1 - progress * SWEEP.lineAlphaLoss;
  fillBand(getSweepBand({ sweep, crossed, thickness: SWEEP.lineThickness }));
  context.globalAlpha = (1 - progress) * SWEEP.glowAlpha;
  fillBand(getSweepBand({ sweep, crossed, thickness: SWEEP.glowThickness }));
};

/**
 * Limits the drawing to the canvas but a box, until the context is restored: the whole canvas and
 * the box, filled with the even-odd rule, leave the box out.
 */
export const clipOut = ({ context, width, height, rect }: ClipOutParams): void => {
  context.save();
  context.beginPath();
  context.rect(0, 0, width, height);
  context.rect(rect.x, rect.y, rect.width, rect.height);
  context.clip('evenodd');
};
