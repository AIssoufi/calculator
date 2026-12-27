/*
 * The constants of the parts of the effects that load on demand: the particle engines. They stay
 * apart from `constants.ts`, which the main script loads: a module shared by the main script and a
 * chunk loads whole with the main script, every one of its constants included.
 */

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
