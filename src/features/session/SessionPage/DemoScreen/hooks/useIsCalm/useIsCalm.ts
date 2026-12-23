import { useAppSelector } from '../../../../../../app/hooks';
import { useMediaQuery } from '../../../../../../hooks/useMediaQuery';
import { selectEffectsSetting } from '../../../../../effects/effectsSlice';
import { REDUCED_MOTION_QUERY } from '../../../../../effects/engine/constants';
import { getSettingIntensity } from '../../../../../effects/utils/intensity';

/**
 * Tells whether the demonstration shows each moment without any motion: the visitor turned the
 * effects off, or their system asks for less motion. It follows both, live.
 *
 * @returns Whether nothing may move.
 */
export const useIsCalm = (): boolean => {
  const intensity = getSettingIntensity(useAppSelector(selectEffectsSetting));
  const isMotionReduced = useMediaQuery(REDUCED_MOTION_QUERY);

  return intensity === 0 || isMotionReduced;
};
