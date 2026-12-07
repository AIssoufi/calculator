import type { EFFECT_TOKEN_NAMES, EFFECTS_INTENSITIES } from './constants';
import type { Sparks } from './engine/types';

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

/** Name of a color of the effects, among the tokens. */
export type EffectColorName = keyof EffectTokens['colors'];

/**
 * An effect that a key press plays (design system README, « Particules et mouvement »): Onde,
 * Gerbe, Étincelle, Anneau, the burst of a `=` that computes nothing, Ligne effacée, Dissolution
 * and Éclats, which shake the screen.
 */
export type PlannedEffect =
  | { recipe: 'wave'; color: EffectColorName }
  | { recipe: 'spray' }
  | { recipe: 'spark' }
  | { recipe: 'ring' }
  | { recipe: 'equalsBurst' }
  | { recipe: 'lineClear' }
  | { recipe: 'dissolve'; text: string; color: EffectColorName }
  | { recipe: 'shards' };

/** The effects of a key press, and the key they start from. */
export interface EffectsPlan {
  /** Identifier of the key pressed (`data-key-id`). */
  keyId: string;
  /** Effects to play, in order. */
  effects: PlannedEffect[];
}

/** The engines of the page and the tokens they read, which the listeners play the effects on. */
export interface EffectsRuntime {
  /** Engine of the `z-ambient` canvas, under the calculator: the dust and its waves. */
  ambient: Sparks;
  /** Engine of the `z-fx` canvas, above it: every other recipe. */
  fx: Sparks;
  /** Values of the effect tokens. */
  tokens: EffectTokens;
}

/**
 * Way of the Envol trail: from the screen to the new row of the history after `=`, or from a row
 * back to the result after « Réutiliser ».
 */
export type TrailDirection = 'toHistory' | 'fromHistory';
