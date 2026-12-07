import type { EffectsSetting } from '../../../effects/types';
import { isEffectsSetting } from '../../../effects/utils/intensity';

/** Parameters of {@link getShownEffectsSetting}. */
interface GetShownEffectsSettingParams {
  /** Setting chosen, or `null` while the effects follow the system. */
  setting: EffectsSetting | null;
  /** Whether the system asks for less motion, `prefers-reduced-motion: reduce`. */
  isReducedMotion: boolean;
}

/**
 * Gives the segment that shows pressed: the setting chosen, or before any choice the one the
 * effects follow, Désactivés when the system asks for less motion and Plein otherwise (design
 * system README, « Particules et mouvement »).
 *
 * @returns The setting of the pressed segment; an unknown setting counts as no choice.
 * @example getShownEffectsSetting({ setting: null, isReducedMotion: true }) // 'off'
 */
export const getShownEffectsSetting = ({
  setting,
  isReducedMotion
}: GetShownEffectsSettingParams): EffectsSetting => {
  if (isEffectsSetting(setting)) {
    return setting;
  }

  return isReducedMotion ? 'off' : 'full';
};
