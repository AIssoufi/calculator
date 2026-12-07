import type { EffectTokens } from '../../types';
import { SWEEP } from '../constants';
import type { Particle, SparksState } from '../types';
import { clipOut, drawDot, drawParticle, drawSweep, drawWave } from './draw';
import { createDustStepper, createParticleStepper, getWaveRadius } from './motion';
import { createSweepParticles, scaleCount } from './particles';

/** What {@link addParticles} needs. */
interface AddParticlesParams {
  /** State of the engine. */
  state: SparksState;
  /** New particles. */
  created: readonly Particle[];
  /** Most particles alive at once: the `particle-max-live` token. */
  maxCount: number;
}

/** What {@link drawFrame} needs. */
interface DrawFrameParams {
  /** Context of the canvas. */
  context: CanvasRenderingContext2D;
  /** State of the engine, which the frame updates. */
  state: SparksState;
  /** Values of the effect tokens. */
  tokens: EffectTokens;
  /** Size of the canvas, in CSS pixels. */
  size: { width: number; height: number };
  /** Time of the frame, on the clock of `requestAnimationFrame`. */
  now: number;
  /** Time since the last frame drawn, in milliseconds. */
  elapsedMs: number;
  /** Multiplier of the number of particles that a sweep releases. */
  intensity: number;
  /** Source of randomness. */
  random: () => number;
}

/** Gives the progress of something that lives, from 0 to 1, or 1 when its life is not positive. */
const getProgress = ({ age, life }: { age: number; life: number }) =>
  life > 0 ? Math.min(1, age / life) : 1;

/**
 * Adds particles, and drops the oldest ones past the cap, so that the engine never draws more
 * than `particle-max-live` at once.
 */
export const addParticles = ({ state, created, maxCount }: AddParticlesParams): void => {
  state.particles.push(...created);

  const overflow = state.particles.length - Math.max(0, maxCount);

  if (overflow > 0) {
    state.particles.splice(0, overflow);
  }
};

/**
 * Advances and draws one frame in additive blending: the waves, the dust they push, the sweeps,
 * which release their particles halfway, and the particles. While a box is protected, nothing is
 * drawn inside it. What ends is removed from the state.
 */
export const drawFrame = ({
  context,
  state,
  tokens,
  size,
  now,
  elapsedMs,
  intensity,
  random
}: DrawFrameParams): void => {
  const { colors, lives, counts, durations, sizes } = tokens;
  const { protection } = state;
  const isProtected = protection !== null && now < protection.until;

  context.globalCompositeOperation = 'source-over';
  context.clearRect(0, 0, size.width, size.height);
  context.globalCompositeOperation = 'lighter';

  if (protection && isProtected) {
    clipOut({ context, ...size, rect: protection.rect });
  }

  state.waves = state.waves.filter(wave => {
    wave.age += elapsedMs;
    wave.radius = getWaveRadius({
      age: wave.age,
      life: durations.wave,
      maxRadius: sizes.waveRadius
    });

    const progress = getProgress({ age: wave.age, life: durations.wave });

    drawWave({ context, wave, progress });

    return progress < 1;
  });

  const stepDust = createDustStepper({ elapsedMs, waves: state.waves, ...size, random });

  for (const mote of state.dust) {
    stepDust(mote);
    drawDot({ context, point: mote, alpha: mote.alpha });
  }

  state.sweeps = state.sweeps.filter(sweep => {
    sweep.age += elapsedMs;

    const progress = getProgress({ age: sweep.age, life: durations.sweep });
    const isReleasing = progress >= SWEEP.releaseProgress && !sweep.hasReleased;

    drawSweep({ context, sweep, progress, color: colors.amber });

    if (isReleasing) {
      sweep.hasReleased = true;
      addParticles({
        state,
        created: createSweepParticles({
          rect: sweep.rect,
          isVertical: sweep.isVertical,
          count: scaleCount({ count: sweep.count, intensity }),
          colors: sweep.colors,
          life: lives.equals,
          random
        }),
        maxCount: counts.maxLive
      });
    }

    return progress < 1;
  });

  const stepParticle = createParticleStepper({ elapsedMs });

  state.particles = state.particles.filter(particle => {
    const isAlive = stepParticle(particle);
    const isVisible = isAlive && particle.delay <= 0;

    if (isVisible) {
      drawParticle({ context, particle });
    }

    return isAlive;
  });

  if (isProtected) {
    context.restore();
  } else {
    state.protection = null;
  }

  context.globalAlpha = 1;
};
