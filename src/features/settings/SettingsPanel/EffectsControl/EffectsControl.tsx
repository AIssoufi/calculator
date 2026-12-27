import { useAppDispatch, useAppSelector } from '../../../../app/hooks';
import { REDUCED_MOTION_QUERY } from '../../../effects/constants';
import { chooseEffectsSetting, selectEffectsSetting } from '../../../effects/effectsSlice';
import type { EffectsSetting, Point } from '../../../effects/types';
import { getCenter, getRect } from '../../../effects/utils/geometry';
import { useMediaQuery } from '../../../../hooks/useMediaQuery';
import { chooseTexts } from '../../../language/language';
import { SegmentedSetting } from '../SegmentedSetting';
import { EFFECTS_SETTINGS } from './constants';
import { EFFECTS_CONTROL_TEXTS } from './texts';
import { getShownEffectsSetting } from './utils';

/** What a choice of a segment tells. */
export interface EffectsChoice {
  /** The setting chosen. */
  setting: EffectsSetting;
  /** Center of the segment pressed, in CSS pixels of the window. */
  origin: Point;
}

/** Props of {@link EffectsControl}. */
interface EffectsControlProps {
  /** Called after each choice, such as to play a preview burst from the segment pressed. */
  onChoose?: (choice: EffectsChoice) => void;
}

/**
 * Renders the setting « Effets » of the Settings mockup: Plein, Doux and Désactivés. Before any
 * choice, the segment the effects follow shows pressed: Désactivés when the system asks for less
 * motion, Plein otherwise, live. A press chooses the setting, which the store keeps for the next
 * visit, even on the segment already pressed, and tells where it happened. Must be rendered inside
 * a react-redux `<Provider>`.
 */
export function EffectsControl({ onChoose }: EffectsControlProps) {
  const dispatch = useAppDispatch();
  const setting = useAppSelector(selectEffectsSetting);
  const isReducedMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  const shownSetting = getShownEffectsSetting({ setting, isReducedMotion });
  const { title, description, options } = chooseTexts(EFFECTS_CONTROL_TEXTS);

  return (
    <SegmentedSetting
      title={title}
      description={description}
      options={EFFECTS_SETTINGS.map(value => ({ value, label: options[value] }))}
      value={shownSetting}
      onChoose={({ value, segment }) => {
        dispatch(chooseEffectsSetting(value));
        onChoose?.({ setting: value, origin: getCenter(getRect(segment)) });
      }}
    />
  );
}
