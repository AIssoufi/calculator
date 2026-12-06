import { DUST, REFERENCE_FRAME_MS } from '../constants';
import type { DustMote, Particle } from '../types';
import { createDustStepper, createParticleStepper, getWaveRadius } from './motion';

/** A particle at rest at the origin, which the tests change. */
const createParticle = (changes: Partial<Particle> = {}): Particle => ({
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  gravity: 0,
  life: 500,
  age: 0,
  size: 1,
  color: '#2ef2ff',
  drag: 1,
  hasStreak: false,
  delay: 0,
  ...changes
});

/** A mote at rest in the middle of a canvas of 400 by 400. */
const createMote = (changes: Partial<DustMote> = {}): DustMote => ({
  x: 200,
  y: 200,
  vx: 0,
  vy: 0,
  size: 1,
  alpha: 0.5,
  color: '#eef1ff',
  ...changes
});

describe('getWaveRadius', () => {
  it('grows from 0 to the full radius, fast then slower', () => {
    expect(getWaveRadius({ age: 0, life: 900, maxRadius: 600 })).toBe(0);
    expect(getWaveRadius({ age: 450, life: 900, maxRadius: 600 })).toBe(525);
    expect(getWaveRadius({ age: 900, life: 900, maxRadius: 600 })).toBe(600);
  });

  it('keeps the full radius past the life, and gives it at once without a life', () => {
    expect(getWaveRadius({ age: 2000, life: 900, maxRadius: 600 })).toBe(600);
    expect(getWaveRadius({ age: 0, life: 0, maxRadius: 600 })).toBe(600);
    expect(getWaveRadius({ age: -10, life: 900, maxRadius: 600 })).toBe(0);
  });
});

describe('createParticleStepper', () => {
  it('moves a particle by its speed for each frame of 60 Hz', () => {
    const particle = createParticle({ vx: 2, vy: -1 });

    expect(createParticleStepper({ elapsedMs: 2 * REFERENCE_FRAME_MS })(particle)).toBe(true);
    expect(particle.x).toBeCloseTo(4);
    expect(particle.y).toBeCloseTo(-2);
    expect(particle.age).toBeCloseTo(2 * REFERENCE_FRAME_MS);
  });

  it('slows a particle down with its friction, and makes it fall with its gravity', () => {
    const particle = createParticle({ vx: 10, gravity: 0.5, drag: 0.5 });

    createParticleStepper({ elapsedMs: REFERENCE_FRAME_MS })(particle);

    expect(particle.vx).toBeCloseTo(5);
    expect(particle.vy).toBeCloseTo(0.5);
  });

  it('keeps a particle waiting for its delay without moving or aging it', () => {
    const particle = createParticle({ vx: 2, delay: 100 });

    expect(createParticleStepper({ elapsedMs: 40 })(particle)).toBe(true);
    expect(particle).toMatchObject({ x: 0, age: 0, delay: 60 });
  });

  it('tells that a particle died at the end of its life', () => {
    const particle = createParticle({ age: 490 });

    expect(createParticleStepper({ elapsedMs: 10 })(particle)).toBe(false);
  });
});

describe('createDustStepper', () => {
  const stepOnce = (mote: DustMote, waves = []) =>
    createDustStepper({
      elapsedMs: REFERENCE_FRAME_MS,
      waves,
      width: 400,
      height: 400,
      random: () => 0.5
    })(mote);

  it('drifts a mote at rest to the right and upward', () => {
    const mote = createMote();

    stepOnce(mote);

    expect(mote.x).toBeCloseTo(200 + DUST.rightwardDrift);
    expect(mote.y).toBeLessThan(200);
  });

  it('pushes a mote near the edge of a wave away from its center', () => {
    const mote = createMote({ x: 300 });
    const wave = { x: 200, y: 200, radius: 100, age: 0, color: '#2ef2ff' };

    createDustStepper({
      elapsedMs: REFERENCE_FRAME_MS,
      waves: [wave],
      width: 400,
      height: 400,
      random: () => 0.5
    })(mote);

    expect(mote.vx).toBeCloseTo(DUST.wavePush * DUST.drag);
  });

  it('leaves a mote far from the edge of a wave alone', () => {
    const mote = createMote({ x: 390 });
    const wave = { x: 200, y: 200, radius: 50, age: 0, color: '#2ef2ff' };

    createDustStepper({
      elapsedMs: REFERENCE_FRAME_MS,
      waves: [wave],
      width: 400,
      height: 400,
      random: () => 0.5
    })(mote);

    expect(mote.vx).toBe(0);
  });

  it('brings a mote that leaves the canvas back on the other side', () => {
    const leavingLeft = createMote({ x: -DUST.wrapMargin - 1, vx: -1 });
    const leavingDown = createMote({ y: 400 + DUST.wrapMargin + 5, vy: 1 });

    stepOnce(leavingLeft);
    stepOnce(leavingDown);

    expect(leavingLeft.x).toBe(400 + DUST.wrapMargin);
    expect(leavingDown.y).toBe(-DUST.wrapMargin);
  });
});
