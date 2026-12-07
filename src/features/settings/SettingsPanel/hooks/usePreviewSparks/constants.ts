import type { EffectColorName } from '../../../../effects/types';

/**
 * Colors of the preview burst, as the Settings mockup throws it: cyan, magenta and amber. Its 26
 * points are the `particle-operator` token of the same value, and its speed, 3, the default speed
 * of a burst (journal J127).
 */
export const PREVIEW_BURST_COLORS: readonly EffectColorName[] = Object.freeze([
  'cyan',
  'magenta',
  'amber'
]);
