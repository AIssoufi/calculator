import { createFakeContext, createTestTokens } from '../../testUtils';
import { RING, SHARDS, SWEEP } from '../constants';
import type { Particle, SparksState } from '../types';
import { addParticles } from './frame';
import { createRecipes } from './recipes';

const TOKENS = createTestTokens();
const { colors, counts, durations, lives } = TOKENS;

/** Creates the recipes of an engine at an intensity, with the state they fill and their spies. */
const setup = (intensity = 1) => {
  const state: SparksState = { particles: [], dust: [], waves: [], sweeps: [], protection: null };
  const kick = vi.fn();
  const add = vi.fn((created: readonly Particle[]) => {
    addParticles({ state, created, maxCount: counts.maxLive });
  });
  const recipes = createRecipes({
    state,
    tokens: TOKENS,
    random: () => 0.5,
    getIntensity: () => intensity,
    add,
    kick
  });

  return { state, kick, add, recipes };
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('createRecipes', () => {
  it('throws a burst of `particle-digit` cyan particles by default', () => {
    const { state, recipes } = setup();

    recipes.burst({ x: 10, y: 20 });

    expect(state.particles).toHaveLength(counts.digit);
    expect(state.particles[0]).toMatchObject({ x: 10, y: 20, color: colors.cyan });
  });

  it('scales the number of particles with the intensity', () => {
    const { state, recipes } = setup(0.4);

    recipes.burst({ x: 0, y: 0, count: 20 });
    recipes.ring({ x: 0, y: 0 });

    expect(state.particles).toHaveLength(8 + Math.round(counts.operator * 0.4));
  });

  it('throws a ring of `particle-operator` magenta particles by default', () => {
    const { state, recipes } = setup();

    recipes.ring({ x: 100, y: 100 });

    expect(state.particles).toHaveLength(counts.operator);
    expect(state.particles[0]).toMatchObject({
      x: 100 + RING.startRadius,
      color: colors.magenta,
      life: lives.operator
    });
  });

  it('throws `particle-error` shards: red, heavy, with streaks', () => {
    const { state, recipes } = setup();

    recipes.shards({ x: 50, y: 60 });

    expect(state.particles).toHaveLength(counts.error);
    expect(state.particles[0]).toMatchObject({
      gravity: SHARDS.gravity,
      hasStreak: true,
      color: colors.red
    });
  });

  it('starts a sweep of `particle-equals` particles, and protects the box asked', () => {
    vi.spyOn(performance, 'now').mockReturnValue(1000);

    const { state, kick, recipes } = setup();
    const rect = { x: 0, y: 100, width: 300, height: 0 };
    const protectedRect = { x: 10, y: 20, width: 280, height: 60 };

    recipes.lineClear({ rect, protectedRect });

    expect(state.sweeps).toEqual([
      expect.objectContaining({ rect, count: counts.equals, hasReleased: false, isVertical: false })
    ]);
    expect(state.protection).toEqual({
      rect: protectedRect,
      until: 1000 + durations.sweep + lives.equals * (SWEEP.lifeMinShare + SWEEP.lifeRandomShare)
    });
    expect(kick).toHaveBeenCalledOnce();
  });

  it('starts a vertical sweep when asked, as along the joint of a landscape layout', () => {
    const { state, recipes } = setup();

    recipes.lineClear({ rect: { x: 400, y: 0, width: 0, height: 390 }, isVertical: true });

    expect(state.sweeps).toEqual([expect.objectContaining({ isVertical: true })]);
  });

  it('starts a sweep without protecting anything when no box is asked', () => {
    const { state, recipes } = setup();

    recipes.lineClear({ rect: { x: 0, y: 0, width: 10, height: 0 } });

    expect(state.protection).toBeNull();
  });

  it('starts a wave in cyan by default, or in the color asked', () => {
    const { state, recipes } = setup();

    recipes.wave({ x: 1, y: 2 });
    recipes.wave({ x: 3, y: 4, color: colors.amber });

    expect(state.waves.map(({ color }) => color)).toEqual([colors.cyan, colors.amber]);
  });

  it('lays a trail of `particle-trail` amber points', () => {
    const { state, recipes } = setup();

    recipes.trail({ from: { x: 0, y: 0 }, to: { x: 100, y: 0 } });

    expect(state.particles).toHaveLength(counts.trail);
    expect(state.particles[0]).toMatchObject({ color: colors.amber, life: lives.trail });
  });

  it('dissolves a text into the points of its pixels, at full intensity only', () => {
    const context = createFakeContext();

    context.imageData = {
      data: Uint8ClampedArray.from([0, 0, 0, 255, 0, 0, 0, 0]),
      width: 2,
      height: 1
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);

    const full = setup(1);
    const soft = setup(0.4);
    const params = { rect: { x: 5, y: 6, width: 2, height: 1 }, text: '8', font: '64px serif' };

    full.recipes.dissolve({ ...params, color: colors.red });
    soft.recipes.dissolve(params);

    expect(full.state.particles).toEqual([
      expect.objectContaining({ x: 5, y: 6, color: colors.red, delay: 0 })
    ]);
    expect(soft.state.particles).toEqual([]);
  });

  it('does nothing at intensity 0', () => {
    const { state, kick, add, recipes } = setup(0);
    const point = { x: 0, y: 0 };
    const rect = { x: 0, y: 0, width: 10, height: 10 };

    recipes.burst(point);
    recipes.ring(point);
    recipes.shards(point);
    recipes.wave(point);
    recipes.trail({ from: point, to: point });
    recipes.lineClear({ rect });
    recipes.lineClear({ rect, isVertical: true });
    recipes.dissolve({ rect, text: '0', font: '64px serif' });

    expect(state).toEqual({ particles: [], dust: [], waves: [], sweeps: [], protection: null });
    expect(add).not.toHaveBeenCalled();
    expect(kick).not.toHaveBeenCalled();
  });
});
