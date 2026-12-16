import type { EffectTokens, Point, Rect } from '../types';

/** A moving point of light, born from a recipe. */
export interface Particle extends Point {
  /** Horizontal speed, in CSS pixels per frame of 60 Hz. */
  vx: number;
  /** Vertical speed, in CSS pixels per frame of 60 Hz. */
  vy: number;
  /** Speed added downward each frame. */
  gravity: number;
  /** Life, in milliseconds. */
  life: number;
  /** Time lived, in milliseconds. */
  age: number;
  /** Radius, in CSS pixels. */
  size: number;
  /** CSS color. */
  color: string;
  /** Share of the speed kept each frame. */
  drag: number;
  /** Whether a streak follows it. */
  hasStreak: boolean;
  /** Time left before it appears, in milliseconds. */
  delay: number;
}

/** A mote of the dust, which drifts until the engine stops. */
export interface DustMote extends Point {
  /** Horizontal speed. */
  vx: number;
  /** Vertical speed. */
  vy: number;
  /** Radius, in CSS pixels. */
  size: number;
  /** Opacity. */
  alpha: number;
  /** CSS color. */
  color: string;
}

/** A circular wave, which pushes the dust as it grows. */
export interface Wave extends Point {
  /** Current radius, in CSS pixels. */
  radius: number;
  /** Time lived, in milliseconds. */
  age: number;
  /** CSS color. */
  color: string;
}

/** The sweep of `=` along a line, which releases its particles halfway. */
export interface Sweep {
  /** Box of the line. */
  rect: Rect;
  /** Whether the line is vertical, swept from the top, rather than horizontal, from the left. */
  isVertical: boolean;
  /** Time lived, in milliseconds. */
  age: number;
  /** Whether it released its particles. */
  hasReleased: boolean;
  /** Number of particles it releases, at full intensity. */
  count: number;
  /** Colors of its particles. */
  colors: readonly string[];
}

/** What an engine draws, which each frame updates. */
export interface SparksState {
  /** Particles of the recipes, oldest first. */
  particles: Particle[];
  /** Motes of the dust. */
  dust: DustMote[];
  /** Waves that grow. */
  waves: Wave[];
  /** Sweeps of `=` that cross their line. */
  sweeps: Sweep[];
  /** Box that no particle crosses until a time of the clock of the frames, or `null`. */
  protection: { rect: Rect; until: number } | null;
}

/** Options of a burst of particles from a point. */
export interface BurstParams extends Point {
  /** Number of particles at full intensity. @default the `particle-digit` token */
  count?: number;
  /** Colors, picked at random for each particle. @default the cyan of the tokens */
  colors?: readonly string[];
  /** Angle of a cone opened upward, in radians; all around without it. */
  cone?: number;
  /** Speed, in CSS pixels per frame of 60 Hz. @default BURST.speed (3) */
  speed?: number;
  /** Speed added downward each frame. @default 0 */
  gravity?: number;
  /** Life, in milliseconds. @default the `life-digit` token */
  life?: number;
  /** Radius, in CSS pixels. @default BURST.size (1.8) */
  size?: number;
  /** Share of the speed kept each frame, from 0 to 1. @default BURST.drag (0.94) */
  drag?: number;
  /** Whether a streak follows each particle. @default false */
  hasStreak?: boolean;
}

/** Options of a ring of particles around a point. */
export interface RingParams extends Point {
  /** Number of particles at full intensity. @default the `particle-operator` token */
  count?: number;
  /** Colors. @default the magenta of the tokens */
  colors?: readonly string[];
  /** Speed, in CSS pixels per frame of 60 Hz. @default RING.speed (4) */
  speed?: number;
  /** Life, in milliseconds. @default the `life-operator` token */
  life?: number;
}

/** Options of the sweep of `=`. */
export interface LineClearParams {
  /** Box of the line, whose middle the sweep follows. */
  rect: Rect;
  /**
   * Whether the line is vertical, as the joint between the screen and the keys in landscape: the
   * sweep runs down its middle from the top, and its particles all leave to the right, toward the
   * keys (`vertical` of `sparks.js`). @default false, a horizontal line swept from the left
   */
  isVertical?: boolean;
  /** Number of particles at full intensity. @default the `particle-equals` token */
  count?: number;
  /** Colors. @default amber, cyan, magenta and ink */
  colors?: readonly string[];
  /**
   * Box that no particle crosses during the sweep and the life of its particles: the result that
   * shows, which stays readable.
   */
  protectedRect?: Rect;
}

/** Options of the dissolution of a text into falling points. */
export interface DissolveParams {
  /** Box of the text, which is right-aligned in it. */
  rect: Rect;
  /** Text that dissolves. */
  text: string;
  /** CSS font of the text, such as `500 64px "Chakra Petch"`. */
  font: string;
  /** Color of the points. @default the ink of the tokens */
  color?: string;
}

/** Options of a trail of points along an arc. */
export interface TrailParams {
  /** Where it starts. */
  from: Point;
  /** Where it ends. */
  to: Point;
  /** Color. @default the amber of the tokens */
  color?: string;
}

/** Options of a wave. */
export interface WaveParams extends Point {
  /** Color. @default the cyan of the tokens */
  color?: string;
}

/** Options of the dust. */
export interface AmbientParams {
  /**
   * Number of motes. @default the `particle-ambient` token, or `particle-ambient-mobile` on a
   * canvas narrower than `bp-compact`
   */
  count?: number;
}

/**
 * The particle engine of the design system (`Particles` guideline), drawn on one canvas, with the
 * API of `sparks.js`. Every recipe does nothing at intensity 0.
 */
export interface Sparks {
  /** Multiplier of the number of particles: 1, 0.4 or 0. */
  readonly intensity: number;
  /** Throws particles from a point, all around or in a cone. */
  burst: (params: BurstParams) => void;
  /** Throws particles from a circle that widens. */
  ring: (params: RingParams) => void;
  /** Sweeps a line, then throws particles all along it. */
  lineClear: (params: LineClearParams) => void;
  /** Turns the pixels of a text into points that fall; only at full intensity. */
  dissolve: (params: DissolveParams) => void;
  /** Throws red shards with gravity. */
  shards: (params: Point) => void;
  /** Draws points along an arc, one after the other. */
  trail: (params: TrailParams) => void;
  /** Draws a circle that widens and pushes the dust. */
  wave: (params: WaveParams) => void;
  /** Starts the dust, which drifts until the engine stops. */
  ambient: (params?: AmbientParams) => void;
  /**
   * Sets the intensity, which stops following the system setting; 0 clears everything. `null`
   * follows the system setting again: full, or 0 when it asks for less motion.
   */
  setIntensity: (intensity: number | null) => void;
  /** Stops the loop, clears the canvas and removes every listener. */
  destroy: () => void;
}

/**
 * The engines of the page and the tokens they read, which the listeners play the effects on. It
 * stays here, with the engine and its canvas, so that `../types.ts`, which the Worker reads through
 * the settings of the accounts, refers to no type of the DOM.
 */
export interface EffectsRuntime {
  /** Engine of the `z-ambient` canvas, under the calculator: the dust and its waves. */
  ambient: Sparks;
  /** Engine of the `z-fx` canvas, above it: every other recipe. */
  fx: Sparks;
  /** Values of the effect tokens. */
  tokens: EffectTokens;
}

/** What {@link createSparks} needs. */
export interface CreateSparksParams {
  /** Canvas to draw on, which fills the viewport. */
  canvas: HTMLCanvasElement;
  /** Values of the effect tokens, read once at start. */
  tokens: EffectTokens;
  /**
   * Intensity to start with, which the system setting then never changes. Without it, the engine
   * follows `prefers-reduced-motion`: 0 when it asks for less motion, 1 otherwise, live.
   */
  intensity?: number;
  /**
   * Whether the loop draws 30 frames a second on a device that cannot hold 60, and on a page laid
   * out for a phone, narrower than `bp-compact` or lower than `bp-short`. @default false
   */
  hasAdaptiveFrameRate?: boolean;
  /** Source of randomness, from 0 included to 1 excluded. @default Math.random */
  random?: () => number;
}
