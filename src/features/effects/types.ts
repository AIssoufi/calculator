import type { EFFECT_TOKEN_NAMES, EFFECTS_INTENSITIES } from './constants';

/** A setting of the effects: Plein, Doux or Désactivés. */
export type EffectsSetting = keyof typeof EFFECTS_INTENSITIES;

/** The values of the effect tokens, by group, as {@link EFFECT_TOKEN_NAMES} names them. */
export interface EffectTokens {
  /** Colors of the particles, as CSS colors. */
  colors: Record<keyof typeof EFFECT_TOKEN_NAMES.colors, string>;
  /** Lives of the particles of each recipe, in milliseconds. */
  lives: Record<keyof typeof EFFECT_TOKEN_NAMES.lives, number>;
  /** Numbers of particles of each recipe, and the caps. */
  counts: Record<keyof typeof EFFECT_TOKEN_NAMES.counts, number>;
  /** Durations and delays, in milliseconds. */
  durations: Record<keyof typeof EFFECT_TOKEN_NAMES.durations, number>;
  /** Lengths, in CSS pixels. */
  sizes: Record<keyof typeof EFFECT_TOKEN_NAMES.sizes, number>;
  /** Highest density of pixels of the canvases. */
  maxPixelRatio: number;
}

/** A point of the viewport, in CSS pixels. */
export interface Point {
  /** Distance from the left edge. */
  x: number;
  /** Distance from the top edge. */
  y: number;
}

/** A box of the viewport, in CSS pixels. */
export interface Rect extends Point {
  /** Width. */
  width: number;
  /** Height. */
  height: number;
}
