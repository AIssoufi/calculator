import { createSparks } from './engine/createSparks';
import type { EffectsRuntime } from './engine/types';
import { readEffectTokens } from './utils/effectTokens';

/** What {@link createEffectsRuntime} needs. */
interface CreateEffectsRuntimeParams {
  /** Canvas of `z-ambient`, under the calculator. */
  ambientCanvas: HTMLCanvasElement;
  /** Canvas of `z-fx`, above it. */
  fxCanvas: HTMLCanvasElement;
}

/**
 * Creates the engines of the page on their canvases, from the tokens read once in the CSS
 * variables of the page, and starts the dust: `particle-ambient` points from `bp-compact` of
 * width, `particle-ambient-mobile` below. The dust drops to 30 frames a second on a device that
 * cannot hold 60; the bursts above keep every frame.
 *
 * @returns The engines and the tokens they read.
 */
export const createEffectsRuntime = ({
  ambientCanvas,
  fxCanvas
}: CreateEffectsRuntimeParams): EffectsRuntime => {
  const style = getComputedStyle(document.documentElement);
  const tokens = readEffectTokens({ readProperty: name => style.getPropertyValue(name) });
  const ambient = createSparks({ canvas: ambientCanvas, tokens, hasAdaptiveFrameRate: true });
  const fx = createSparks({ canvas: fxCanvas, tokens });

  ambient.ambient();

  return { ambient, fx, tokens };
};
