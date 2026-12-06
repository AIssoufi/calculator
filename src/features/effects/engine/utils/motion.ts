import { DUST, REFERENCE_FRAME_MS } from '../constants';
import type { DustMote, Particle, Wave } from '../types';
import { randomAroundZero } from './particles';

/** What {@link getWaveRadius} needs. */
interface GetWaveRadiusParams {
  /** Time the wave lived, in milliseconds. */
  age: number;
  /** Its life, the `dur-wave` token. */
  life: number;
  /** Its radius at the end, the `wave-radius` token. */
  maxRadius: number;
}

/** What {@link createParticleStepper} needs. */
interface CreateParticleStepperParams {
  /** Time since the last frame, in milliseconds. */
  elapsedMs: number;
}

/** What {@link createDustStepper} needs. */
interface CreateDustStepperParams {
  /** Time since the last frame, in milliseconds. */
  elapsedMs: number;
  /** Waves that push the dust. */
  waves: readonly Wave[];
  /** Width of the canvas, in CSS pixels. */
  width: number;
  /** Height of the canvas, in CSS pixels. */
  height: number;
  /** Source of randomness. */
  random: () => number;
}

/**
 * Gives the radius of a wave, which grows fast then slows down (cubic ease-out).
 *
 * @returns The radius in CSS pixels, from 0 to the full radius, which it keeps after its life.
 */
export const getWaveRadius = ({ age, life, maxRadius }: GetWaveRadiusParams): number => {
  const progress = life > 0 ? Math.min(1, Math.max(0, age / life)) : 1;

  return maxRadius * (1 - (1 - progress) ** 3);
};

/**
 * Creates the step of the particles for one frame: each one waits for its delay, ages, slows down,
 * falls and moves, in proportion to the time of the frame.
 *
 * @returns A function that moves a particle and tells whether it still lives.
 */
export const createParticleStepper = ({ elapsedMs }: CreateParticleStepperParams) => {
  const frames = elapsedMs / REFERENCE_FRAME_MS;

  return (particle: Particle): boolean => {
    if (particle.delay > 0) {
      particle.delay -= elapsedMs;

      return true;
    }

    particle.age += elapsedMs;

    const isDead = particle.age >= particle.life;

    if (isDead) {
      return false;
    }

    const kept = particle.drag ** frames;

    particle.vx *= kept;
    particle.vy = particle.vy * kept + particle.gravity * frames;
    particle.x += particle.vx * frames;
    particle.y += particle.vy * frames;

    return true;
  };
};

/**
 * Creates the step of the dust for one frame: a wave pushes the motes near its edge, every mote
 * slows down, wanders a little, drifts to the right and upward, and comes back on the other side
 * of the canvas when it leaves it.
 *
 * @returns A function that moves a mote.
 */
export const createDustStepper = ({
  elapsedMs,
  waves,
  width,
  height,
  random
}: CreateDustStepperParams) => {
  const frames = elapsedMs / REFERENCE_FRAME_MS;
  const wrap = ({ value, size }: { value: number; size: number }) => {
    if (value < -DUST.wrapMargin) {
      return size + DUST.wrapMargin;
    }

    return value > size + DUST.wrapMargin ? -DUST.wrapMargin : value;
  };

  return (mote: DustMote): void => {
    for (const wave of waves) {
      const dx = mote.x - wave.x;
      const dy = mote.y - wave.y;
      const distance = Math.hypot(dx, dy) || 1;
      const isNearTheEdge = Math.abs(distance - wave.radius) < DUST.waveBand;

      if (isNearTheEdge) {
        mote.vx += (dx / distance) * DUST.wavePush;
        mote.vy += (dy / distance) * DUST.wavePush;
      }
    }

    mote.vx = mote.vx * DUST.drag + randomAroundZero(random) * DUST.jitter;
    mote.vy = mote.vy * DUST.drag + randomAroundZero(random) * DUST.jitter - DUST.upwardJitter;
    mote.x = wrap({ value: mote.x + mote.vx * frames + DUST.rightwardDrift, size: width });
    mote.y = wrap({ value: mote.y + mote.vy * frames, size: height });
  };
};
