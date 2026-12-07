import { createFakeContext, createTestTokens } from '../../testUtils';
import { SWEEP } from '../constants';
import type { Particle, SparksState } from '../types';
import { addParticles, drawFrame } from './frame';

const TOKENS = createTestTokens();
const SIZE = { width: 400, height: 800 };

/** An empty state of an engine. */
const createState = (): SparksState => ({
  particles: [],
  dust: [],
  waves: [],
  sweeps: [],
  protection: null
});

/** A particle that lives 500 ms, at rest. */
const createParticle = (x = 0): Particle => ({
  x,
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
  delay: 0
});

/** Draws one frame of a state, at a time and after a delay that the test gives. */
const draw = ({
  state,
  now = 1000,
  elapsedMs = 16,
  intensity = 1
}: {
  state: SparksState;
  now?: number;
  elapsedMs?: number;
  intensity?: number;
}) => {
  const context = createFakeContext();

  drawFrame({
    context,
    state,
    tokens: TOKENS,
    size: SIZE,
    now,
    elapsedMs,
    intensity,
    random: () => 0.5
  });

  return context;
};

describe('addParticles', () => {
  it('adds the particles after the others', () => {
    const state = createState();

    addParticles({ state, created: [createParticle(1)], maxCount: 900 });
    addParticles({ state, created: [createParticle(2)], maxCount: 900 });

    expect(state.particles.map(({ x }) => x)).toEqual([1, 2]);
  });

  it('drops the oldest particles past the cap', () => {
    const state = createState();

    addParticles({ state, created: [1, 2, 3].map(createParticle), maxCount: 2 });

    expect(state.particles.map(({ x }) => x)).toEqual([2, 3]);
  });

  it.each([0, -1])('keeps no particle with a cap of %d', maxCount => {
    const state = createState();

    addParticles({ state, created: [createParticle()], maxCount });

    expect(state.particles).toEqual([]);
  });
});

describe('drawFrame', () => {
  it('clears the canvas, then draws in additive blending', () => {
    const state = createState();

    state.particles.push(createParticle());

    const context = draw({ state });
    const [clear] = context.callsOf('clearRect');

    expect(clear.args).toEqual([0, 0, 400, 800]);
    expect(clear.state.composite).toBe('source-over');
    expect(context.callsOf('fill')[0].state.composite).toBe('lighter');
    expect(context.globalAlpha).toBe(1);
  });

  it('removes the particles at the end of their life', () => {
    const state = createState();

    state.particles.push({ ...createParticle(), age: 490 }, createParticle());
    draw({ state, elapsedMs: 16 });

    expect(state.particles).toHaveLength(1);
  });

  it('does not draw a particle that waits for its delay', () => {
    const state = createState();

    state.particles.push({ ...createParticle(), delay: 100 });

    expect(draw({ state }).callsOf('fill')).toEqual([]);
    expect(state.particles).toHaveLength(1);
  });

  it('grows the waves, and removes them at the end of `dur-wave`', () => {
    const state = createState();

    state.waves.push({ x: 0, y: 0, radius: 0, age: 0, color: '#2ef2ff' });
    draw({ state, elapsedMs: TOKENS.durations.wave / 2 });

    expect(state.waves[0].radius).toBeGreaterThan(0);

    draw({ state, elapsedMs: TOKENS.durations.wave / 2 });

    expect(state.waves).toEqual([]);
  });

  it('moves and draws the dust, which stays', () => {
    const state = createState();

    state.dust.push({ x: 200, y: 400, vx: 0, vy: 0, size: 1, alpha: 0.4, color: '#eef1ff' });

    const context = draw({ state });

    expect(context.callsOf('fill')).toHaveLength(2);
    expect(state.dust).toHaveLength(1);
  });

  it('releases the particles of a sweep once, past the middle of its crossing', () => {
    const state = createState();
    const sweepLife = TOKENS.durations.sweep;

    state.sweeps.push({
      rect: { x: 0, y: 100, width: 300, height: 0 },
      isVertical: false,
      age: 0,
      hasReleased: false,
      count: 120,
      colors: ['#ffc83d']
    });
    draw({ state, elapsedMs: sweepLife * (SWEEP.releaseProgress - 0.1) });

    expect(state.particles).toEqual([]);

    draw({ state, elapsedMs: sweepLife * 0.2, intensity: 0.4 });

    expect(state.particles).toHaveLength(48);
    expect(state.sweeps[0].hasReleased).toBe(true);

    draw({ state, elapsedMs: sweepLife });

    expect(state.particles.length).toBeLessThanOrEqual(48);
    expect(state.sweeps).toEqual([]);
  });

  it('releases the particles of a vertical sweep along its line, toward the right', () => {
    const state = createState();

    state.sweeps.push({
      rect: { x: 400, y: 10, width: 0, height: 370 },
      isVertical: true,
      age: 0,
      hasReleased: false,
      count: 120,
      colors: ['#ffc83d']
    });
    draw({ state, elapsedMs: TOKENS.durations.sweep * SWEEP.releaseProgress });

    expect(state.particles).toHaveLength(120);
    // The randomness of the frame, 0.5, aims every particle to the left, which the line turns
    // right.
    expect(state.particles.every(({ vx }) => vx > 0)).toBe(true);
    expect(state.particles.every(({ x }) => x >= 400)).toBe(true);
  });

  it('draws nothing inside the protected box until its time, then forgets it', () => {
    const state = createState();
    const rect = { x: 10, y: 20, width: 30, height: 40 };

    state.particles.push(createParticle());
    state.protection = { rect, until: 2000 };

    const protectedFrame = draw({ state, now: 1500 });

    expect(protectedFrame.callsOf('clip')).toHaveLength(1);
    expect(protectedFrame.callsOf('restore')).toHaveLength(1);
    expect(state.protection).toEqual({ rect, until: 2000 });

    const freeFrame = draw({ state, now: 2000 });

    expect(freeFrame.callsOf('clip')).toEqual([]);
    expect(freeFrame.callsOf('restore')).toEqual([]);
    expect(state.protection).toBeNull();
  });
});
