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

/** Draws the sweep of `=`: a line that crosses the box from the left, in a fading glow. */
export const drawSweep = ({ context, sweep, progress, color }: DrawSweepParams): void => {
  const middle = sweep.rect.y + sweep.rect.height / 2;
  const length = sweep.rect.width * Math.min(1, progress * SWEEP.crossingSpeed);

  context.fillStyle = color;
  context.globalAlpha = 1 - progress * SWEEP.lineAlphaLoss;
  context.fillRect(sweep.rect.x, middle - SWEEP.lineHeight / 2, length, SWEEP.lineHeight);
  context.globalAlpha = (1 - progress) * SWEEP.glowAlpha;
  context.fillRect(sweep.rect.x, middle - SWEEP.glowHeight / 2, length, SWEEP.glowHeight);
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
