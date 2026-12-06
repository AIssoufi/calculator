/**
 * Settings of the effects (design system README, « Particules et mouvement »): Plein, Doux and
 * Désactivés, which multiply the number of particles.
 */
export const EFFECTS_INTENSITIES = Object.freeze({
  /** Plein: every particle. */
  full: 1,
  /** Doux: fewer particles, and no dissolution. */
  soft: 0.4,
  /** Désactivés: no particle, no dust, and the animation loop stops. */
  off: 0
});

/**
 * Lowest intensity at which the dissolution of the result plays: Doux has none (reference value
 * of `sparks.js`, no token).
 */
export const DISSOLVE_MIN_INTENSITY = 0.9;

/** Media query of the system setting that asks for less motion. */
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Names of the CSS variables of `tokens.css` that the effects read once at start, without their
 * leading `--`: one source for the CSS and the script.
 */
export const EFFECT_TOKEN_NAMES = Object.freeze({
  colors: {
    cyan: 'neon-cyan',
    magenta: 'neon-magenta',
    amber: 'neon-amber',
    ink: 'ink',
    red: 'neon-red',
    lime: 'neon-lime'
  },
  lives: {
    digit: 'life-digit',
    function: 'life-function',
    operator: 'life-operator',
    equals: 'life-equals',
    dissolve: 'life-dissolve',
    shards: 'life-shards',
    trail: 'life-trail'
  },
  counts: {
    digit: 'particle-digit',
    function: 'particle-function',
    operator: 'particle-operator',
    equals: 'particle-equals',
    error: 'particle-error',
    trail: 'particle-trail',
    clearMax: 'particle-clear-max',
    ambient: 'particle-ambient',
    ambientMobile: 'particle-ambient-mobile',
    maxLive: 'particle-max-live'
  },
  durations: {
    sweep: 'dur-sweep',
    wave: 'dur-wave',
    shake: 'dur-shake',
    dissolveDelay: 'delay-dissolve',
    trailDelay: 'delay-trail'
  },
  sizes: {
    sampleStep: 'sample-step',
    trailArc: 'trail-arc',
    waveRadius: 'wave-radius',
    shakeDistance: 'shake-distance',
    compactWidth: 'bp-compact',
    shortHeight: 'bp-short',
    smallGap: 'space-2',
    largeGap: 'space-8',
    resultMargin: 'space-16'
  },
  maxPixelRatio: 'particle-max-dpr'
});

/**
 * The spray of a digit or the comma: a cone opened upward, faster than a burst (values of the
 * mockup `Main.dc.html`, no token, like the speeds of `sparks.js`: journal J4).
 */
export const SPRAY = Object.freeze({ cone: 2.2, speed: 3.2 });

/** Speed of the spark of `C`, `AC`, `±` and `%` (value of the mockup `Main.dc.html`, no token). */
export const SPARK_SPEED = 2.4;

/** Speed of the burst of a `=` that computes nothing (value of the mockup, no token). */
export const EQUALS_BURST_SPEED = 2;

/** Times the screen shakes, left then right, on an error (design system README, « Éclats »). */
export const SHAKE_CYCLES = 3;
