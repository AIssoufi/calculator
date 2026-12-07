import type { EffectTokens } from '../../types';
import { BURST, DISSOLVE_MIN_INTENSITY, RING, SHARDS, SWEEP } from '../constants';
import type { Particle, Sparks, SparksState } from '../types';
import {
  createBurstParticles,
  createDissolveParticles,
  createRingParticles,
  createTrailParticles,
  scaleCount
} from './particles';
import { sampleTextPoints } from './text';

/** The recipes of an engine: what it throws, sweeps, dissolves or draws on a call. */
export type Recipes = Pick<
  Sparks,
  'burst' | 'ring' | 'lineClear' | 'dissolve' | 'shards' | 'trail' | 'wave'
>;

/** What {@link createRecipes} needs. */
interface CreateRecipesParams {
  /** State of the engine, which the recipes fill. */
  state: SparksState;
  /** Values of the effect tokens. */
  tokens: EffectTokens;
  /** Source of randomness. */
  random: () => number;
  /** Gives the current intensity of the engine. */
  getIntensity: () => number;
  /** Adds particles to the engine and starts its loop. */
  add: (created: readonly Particle[]) => void;
  /** Starts the loop of the engine. */
  kick: () => void;
}

/**
 * Creates the recipes of an engine, which read the tokens for what a call leaves out. At
 * intensity 0 they do nothing; the number of their particles follows the intensity, and the
 * dissolution plays only at full intensity.
 *
 * @returns The recipes, with the API of `sparks.js`.
 */
export const createRecipes = ({
  state,
  tokens,
  random,
  getIntensity,
  add,
  kick
}: CreateRecipesParams): Recipes => {
  const { colors, lives, counts, durations, sizes } = tokens;
  const equalsLifeMax = lives.equals * (SWEEP.lifeMinShare + SWEEP.lifeRandomShare);
  const scale = (count: number) => scaleCount({ count, intensity: getIntensity() });

  const burst: Recipes['burst'] = params => {
    if (getIntensity()) {
      add(
        createBurstParticles({
          origin: params,
          count: scale(params.count ?? counts.digit),
          colors: params.colors ?? [colors.cyan],
          cone: params.cone,
          speed: params.speed ?? BURST.speed,
          gravity: params.gravity ?? 0,
          life: params.life ?? lives.digit,
          size: params.size ?? BURST.size,
          drag: params.drag ?? BURST.drag,
          hasStreak: params.hasStreak ?? false,
          random
        })
      );
    }
  };

  return {
    burst,
    ring: ({ x, y, count, colors: ringColors, speed, life }) => {
      if (getIntensity()) {
        add(
          createRingParticles({
            center: { x, y },
            count: scale(count ?? counts.operator),
            colors: ringColors ?? [colors.magenta],
            speed: speed ?? RING.speed,
            life: life ?? lives.operator,
            random
          })
        );
      }
    },
    lineClear: ({ rect, isVertical = false, count, colors: sweepColors, protectedRect }) => {
      if (!getIntensity()) {
        return;
      }

      state.sweeps.push({
        rect,
        isVertical,
        age: 0,
        hasReleased: false,
        count: count ?? counts.equals,
        colors: sweepColors ?? [colors.amber, colors.amber, colors.cyan, colors.magenta, colors.ink]
      });

      if (protectedRect) {
        const until = performance.now() + durations.sweep + equalsLifeMax;

        state.protection = { rect: protectedRect, until };
      }

      kick();
    },
    dissolve: ({ rect, text, font, color }) => {
      if (getIntensity() >= DISSOLVE_MIN_INTENSITY) {
        const points = sampleTextPoints({
          size: rect,
          text,
          font,
          color: colors.ink,
          step: sizes.sampleStep,
          maxCount: counts.clearMax
        });

        add(
          createDissolveParticles({
            rect,
            points,
            color: color ?? colors.ink,
            life: lives.dissolve,
            delay: durations.dissolveDelay,
            random
          })
        );
      }
    },
    shards: ({ x, y }) =>
      burst({
        x,
        y,
        count: counts.error,
        colors: [colors.red, colors.red, colors.ink],
        speed: SHARDS.speed,
        gravity: SHARDS.gravity,
        life: lives.shards,
        size: SHARDS.size,
        hasStreak: true
      }),
    trail: ({ from, to, color }) => {
      if (getIntensity()) {
        add(
          createTrailParticles({
            from,
            to,
            count: scale(counts.trail),
            color: color ?? colors.amber,
            life: lives.trail,
            arc: sizes.trailArc,
            delay: durations.trailDelay
          })
        );
      }
    },
    wave: ({ x, y, color }) => {
      if (getIntensity()) {
        state.waves.push({ x, y, radius: 0, age: 0, color: color ?? colors.cyan });
        kick();
      }
    }
  };
};
