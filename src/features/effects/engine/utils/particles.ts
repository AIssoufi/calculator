import type { Point, Rect } from '../../types';
import { BURST, DISSOLVE, DUST, FULL_TURN, RING, SWEEP, TRAIL, UP_ANGLE } from '../constants';
import type { DustMote, Particle } from '../types';

/** A source of randomness, from 0 included to 1 excluded, like `Math.random`. */
type Random = () => number;

/** Middle of the values of a {@link Random}: subtracting it centers them on zero. */
const RANDOM_MIDDLE = 0.5;

/**
 * Draws a random number centered on zero, from -0.5 included to 0.5 excluded: a jitter that goes
 * either way as often.
 *
 * @param random - Source of randomness, from 0 included to 1 excluded.
 * @returns The number, from -0.5 included to 0.5 excluded.
 *
 * @example
 * randomAroundZero(() => 0.75); // 0.25
 */
export const randomAroundZero = (random: Random): number => random() - RANDOM_MIDDLE;

/** What {@link pick} needs. */
interface PickParams<Item> {
  /** Items to pick from. */
  items: readonly Item[];
  /** Source of randomness. */
  random: Random;
}

/** What {@link scaleCount} needs. */
interface ScaleCountParams {
  /** Number of particles at full intensity. */
  count: number;
  /** Multiplier: 1, 0.4 or 0. */
  intensity: number;
}

/** What {@link createBurstParticles} needs. */
interface CreateBurstParticlesParams {
  /** Where the particles start. */
  origin: Point;
  /** Number of particles. */
  count: number;
  /** Colors, picked at random. */
  colors: readonly string[];
  /** Angle of a cone opened upward, in radians; all around without it. */
  cone?: number;
  /** Speed. */
  speed: number;
  /** Speed added downward each frame. */
  gravity: number;
  /** Life, in milliseconds. */
  life: number;
  /** Radius. */
  size: number;
  /** Share of the speed kept each frame. */
  drag: number;
  /** Whether a streak follows each particle. */
  hasStreak: boolean;
  /** Source of randomness. */
  random: Random;
}

/** What {@link createRingParticles} needs. */
interface CreateRingParticlesParams {
  /** Center of the ring. */
  center: Point;
  /** Number of particles, spread evenly around it. */
  count: number;
  /** Colors, picked at random. */
  colors: readonly string[];
  /** Speed. */
  speed: number;
  /** Life, in milliseconds. */
  life: number;
  /** Source of randomness. */
  random: Random;
}

/** What {@link getSweepStart} needs. */
interface GetSweepStartParams {
  /** Box of the line. */
  rect: Rect;
  /** Whether the line is vertical. */
  isVertical: boolean;
  /** Source of randomness. */
  random: Random;
}

/** What {@link createSweepParticles} needs. */
interface CreateSweepParticlesParams {
  /** Box of the line, whose middle they leave from. */
  rect: Rect;
  /** Whether the line is vertical, swept from the top. @default false */
  isVertical?: boolean;
  /** Number of particles. */
  count: number;
  /** Colors, picked at random. */
  colors: readonly string[];
  /** Life, in milliseconds, before its share of randomness. */
  life: number;
  /** Source of randomness. */
  random: Random;
}

/** What {@link createDissolveParticles} needs. */
interface CreateDissolveParticlesParams {
  /** Box of the text. */
  rect: Rect;
  /** Points of the text, from the corner of its box. */
  points: readonly Point[];
  /** Color. */
  color: string;
  /** Life, in milliseconds, before its share of randomness. */
  life: number;
  /** Delay of the point at the right edge: the text dissolves from left to right. */
  delay: number;
  /** Source of randomness. */
  random: Random;
}

/** What {@link createTrailParticles} needs. */
interface CreateTrailParticlesParams {
  /** Where the arc starts. */
  from: Point;
  /** Where it ends. */
  to: Point;
  /** Number of points. */
  count: number;
  /** Color. */
  color: string;
  /** Life, in milliseconds. */
  life: number;
  /** Height of the arc, in CSS pixels. */
  arc: number;
  /** Delay of the last point: the points appear one after the other. */
  delay: number;
}

/** What {@link createDust} needs. */
interface CreateDustParams {
  /** Number of motes. */
  count: number;
  /** Width of the canvas, in CSS pixels. */
  width: number;
  /** Height of the canvas, in CSS pixels. */
  height: number;
  /** Colors, picked at random. */
  colors: readonly string[];
  /** Source of randomness. */
  random: Random;
}

/**
 * Picks an item at random.
 *
 * @returns The item, or `undefined` when there is none.
 */
export const pick = <Item>({ items, random }: PickParams<Item>): Item | undefined =>
  items[Math.floor(random() * items.length)];

/**
 * Gives the number of particles of a recipe at an intensity, rounded.
 *
 * @returns A whole number, 0 for a count or an intensity that is not a positive number.
 */
export const scaleCount = ({ count, intensity }: ScaleCountParams): number => {
  const scaled = Math.round(count * intensity);

  return Number.isFinite(scaled) && scaled > 0 ? scaled : 0;
};

/** Gives a value with a share of randomness: `min` of it at least, `min + range` at most. */
const randomShare = ({ min, range, random }: { min: number; range: number; random: Random }) =>
  min + random() * range;

/**
 * Creates the particles of a burst: thrown from a point, all around or in a cone opened upward,
 * each with its own share of speed, life and size.
 */
export const createBurstParticles = ({
  origin,
  count,
  colors,
  cone,
  speed,
  gravity,
  life,
  size,
  drag,
  hasStreak,
  random
}: CreateBurstParticlesParams): Particle[] =>
  Array.from({ length: count }, () => {
    const angle =
      cone === undefined ? random() * FULL_TURN : UP_ANGLE + randomAroundZero(random) * cone;
    const particleSpeed =
      speed * randomShare({ min: BURST.speedMinShare, range: BURST.speedRandomShare, random });

    return {
      x: origin.x,
      y: origin.y,
      vx: Math.cos(angle) * particleSpeed,
      vy: Math.sin(angle) * particleSpeed,
      gravity,
      life: life * randomShare({ min: BURST.lifeMinShare, range: BURST.lifeRandomShare, random }),
      age: 0,
      size: size * randomShare({ min: BURST.sizeMinShare, range: BURST.sizeRandomShare, random }),
      color: pick({ items: colors, random }) ?? '',
      drag,
      hasStreak,
      delay: 0
    };
  });

/** Creates the particles of a ring: spread evenly on a small circle, thrown outward. */
export const createRingParticles = ({
  center,
  count,
  colors,
  speed,
  life,
  random
}: CreateRingParticlesParams): Particle[] =>
  Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * FULL_TURN;

    return {
      x: center.x + Math.cos(angle) * RING.startRadius,
      y: center.y + Math.sin(angle) * RING.startRadius,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      gravity: 0,
      life,
      age: 0,
      size: RING.size,
      color: pick({ items: colors, random }) ?? '',
      drag: RING.drag,
      hasStreak: true,
      delay: 0
    };
  });

/**
 * Gives where a particle of the sweep starts: anywhere along the line, and near its middle across
 * it.
 */
const getSweepStart = ({ rect, isVertical, random }: GetSweepStartParams): Point => {
  if (isVertical) {
    return {
      x: rect.x + rect.width / 2 + randomAroundZero(random) * SWEEP.acrossJitter,
      y: rect.y + random() * rect.height
    };
  }

  return {
    x: rect.x + random() * rect.width,
    y: rect.y + rect.height / 2 + randomAroundZero(random) * SWEEP.acrossJitter
  };
};

/**
 * Creates the particles that the sweep of `=` releases all along its line. Those of a vertical
 * line all leave to the right, toward the keys.
 */
export const createSweepParticles = ({
  rect,
  isVertical = false,
  count,
  colors,
  life,
  random
}: CreateSweepParticlesParams): Particle[] =>
  Array.from({ length: count }, () => {
    const angle = random() * FULL_TURN;
    const speed = randomShare({ min: SWEEP.speedMin, range: SWEEP.speedRange, random });
    const horizontalSpeed = Math.cos(angle) * speed;

    return {
      ...getSweepStart({ rect, isVertical, random }),
      vx: isVertical ? Math.abs(horizontalSpeed) : horizontalSpeed,
      vy: Math.sin(angle) * speed - SWEEP.upwardSpeed,
      gravity: SWEEP.gravity,
      life: life * randomShare({ min: SWEEP.lifeMinShare, range: SWEEP.lifeRandomShare, random }),
      age: 0,
      size: randomShare({ min: SWEEP.sizeMin, range: SWEEP.sizeRange, random }),
      color: pick({ items: colors, random }) ?? '',
      drag: SWEEP.drag,
      hasStreak: random() < SWEEP.streakShare,
      delay: 0
    };
  });

/** Creates the falling points of a dissolving text, which leave from left to right. */
export const createDissolveParticles = ({
  rect,
  points,
  color,
  life,
  delay,
  random
}: CreateDissolveParticlesParams): Particle[] =>
  points.map(point => ({
    x: rect.x + point.x,
    y: rect.y + point.y,
    vx: randomAroundZero(random) * DISSOLVE.speedRange,
    vy: -random() * DISSOLVE.upwardSpeed,
    gravity: DISSOLVE.gravity,
    life:
      life * randomShare({ min: DISSOLVE.lifeMinShare, range: DISSOLVE.lifeRandomShare, random }),
    age: 0,
    size: DISSOLVE.size,
    color,
    drag: DISSOLVE.drag,
    hasStreak: false,
    delay: rect.width > 0 ? (point.x / rect.width) * delay : 0
  }));

/** Creates the points of a trail along an arc, each appearing after the previous one. */
export const createTrailParticles = ({
  from,
  to,
  count,
  color,
  life,
  arc,
  delay
}: CreateTrailParticlesParams): Particle[] =>
  Array.from({ length: count }, (_, index) => {
    const progress = index / count;

    return {
      x: from.x + (to.x - from.x) * progress,
      y: from.y + (to.y - from.y) * progress - Math.sin(progress * Math.PI) * arc,
      vx: 0,
      vy: 0,
      gravity: 0,
      life,
      age: 0,
      size: TRAIL.size - progress,
      color,
      drag: TRAIL.drag,
      hasStreak: false,
      delay: progress * delay
    };
  });

/** Creates the motes of the dust, spread over the canvas, drifting slowly and slightly upward. */
export const createDust = ({
  count,
  width,
  height,
  colors,
  random
}: CreateDustParams): DustMote[] =>
  Array.from({ length: count }, () => ({
    x: random() * width,
    y: random() * height,
    vx: randomAroundZero(random) * DUST.speedRange,
    vy: randomAroundZero(random) * DUST.speedRange - DUST.upwardSpeed,
    size: randomShare({ min: DUST.sizeMin, range: DUST.sizeRange, random }),
    alpha: randomShare({ min: DUST.alphaMin, range: DUST.alphaRange, random }),
    color: pick({ items: colors, random }) ?? ''
  }));
