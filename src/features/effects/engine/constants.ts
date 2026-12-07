// Settings of the rendering of the particles: speeds, sizes, frictions and shares of randomness.
// They are reference values of `docs/design/refonte-neon/effets/sparks.js`, with no token: the
// designer keeps them in the module of the effects, as rendering settings rather than choices of
// design (journal J4 of ECARTS.md). Only `FRAME_RATE`, which measures the device, is new to the
// port (journal J57). Speeds are in CSS pixels per frame of 60 Hz, frictions are the share of the
// speed kept per frame.

/** Duration of a frame at 60 Hz, in milliseconds: the unit of the speeds. */
export const REFERENCE_FRAME_MS = 1000 / 60;

/** Longest time one frame advances the particles, so that a stalled tab does not make them jump. */
export const MAX_FRAME_MS = 32;

/** Lowest intensity at which the dissolution of the result plays: Doux has none. */
export const DISSOLVE_MIN_INTENSITY = 0.9;

/** Media query of the system setting that asks for less motion. */
export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/** A full turn, in radians. */
export const FULL_TURN = 2 * Math.PI;

/** Direction straight up, in radians, the axis of a cone. */
export const UP_ANGLE = -Math.PI / 2;

/** A burst: its default speed, size and friction, and the share of randomness of each. */
export const BURST = Object.freeze({
  speed: 3,
  speedMinShare: 0.35,
  speedRandomShare: 0.9,
  lifeMinShare: 0.6,
  lifeRandomShare: 0.5,
  size: 1.8,
  sizeMinShare: 0.6,
  sizeRandomShare: 0.8,
  drag: 0.94
});

/** A ring: the radius it starts from, its speed, its size and its friction. */
export const RING = Object.freeze({
  startRadius: 6,
  speed: 4,
  size: 2,
  drag: 0.93
});

/** The shards of an error: their speed, gravity and size. */
export const SHARDS = Object.freeze({
  speed: 4.5,
  gravity: 0.14,
  size: 2.2
});

/** The dust: its speed, size, opacity, friction, drift, and how far a wave pushes it. */
export const DUST = Object.freeze({
  speedRange: 0.15,
  upwardSpeed: 0.05,
  sizeMin: 0.3,
  sizeRange: 1.4,
  alphaMin: 0.15,
  alphaRange: 0.5,
  drag: 0.97,
  jitter: 0.01,
  upwardJitter: 0.001,
  rightwardDrift: 0.05,
  wrapMargin: 10,
  waveBand: 40,
  wavePush: 0.5
});

/** A wave: its opacity at start and the width of its line. */
export const WAVE = Object.freeze({
  alpha: 0.25,
  lineWidth: 1.5
});

/**
 * The sweep of `=`: the thickness of its line and of its glow, how fast the line crosses, when the
 * particles leave it, how far across the line they start, and the particles themselves.
 */
export const SWEEP = Object.freeze({
  lineThickness: 3,
  lineAlphaLoss: 0.6,
  glowThickness: 28,
  glowAlpha: 0.35,
  crossingSpeed: 1.6,
  releaseProgress: 0.55,
  acrossJitter: 10,
  speedMin: 1,
  speedRange: 5,
  upwardSpeed: 1.2,
  gravity: 0.03,
  lifeMinShare: 0.65,
  lifeRandomShare: 0.45,
  sizeMin: 1.2,
  sizeRange: 1.8,
  drag: 0.955,
  streakShare: 0.4
});

/** The dissolution of the result: how its points fall, and where the text sits in its box. */
export const DISSOLVE = Object.freeze({
  speedRange: 0.8,
  upwardSpeed: 0.6,
  gravity: 0.06,
  lifeMinShare: 0.6,
  lifeRandomShare: 0.4,
  size: 1.3,
  drag: 0.985,
  baseline: 0.82,
  alphaThreshold: 128
});

/** The trail from the result to the history: the size of its first point, and no friction. */
export const TRAIL = Object.freeze({
  size: 2.2,
  drag: 1
});

/** A point of light: its halo, wider and fainter, and the streak behind a fast particle. */
export const DOT = Object.freeze({
  haloScale: 4,
  haloAlpha: 0.22,
  streakAlpha: 0.8,
  streakLength: 3
});

/**
 * The frame rate of the dust: it drops to 30 frames a second when the device cannot hold 60
 * (design system README, « Performance »). `sparks.js` has no such measure: the port averages the
 * first 60 frames and calls a device slow under 50 a second, values new to it (journal J57).
 */
export const FRAME_RATE = Object.freeze({
  sampleSize: 60,
  slowFrameMs: 1000 / 50,
  reducedFrameMs: 1000 / 30
});

/** Channels of a pixel in the data of a canvas: red, green, blue and alpha. */
export const RGBA_CHANNEL_COUNT = 4;

/** Index of the alpha channel in a pixel of the data of a canvas. */
export const ALPHA_CHANNEL = 3;
