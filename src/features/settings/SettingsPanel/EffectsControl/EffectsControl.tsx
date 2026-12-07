import { useId } from 'react';

import { useAppDispatch, useAppSelector } from '../../../../app/hooks';
import { chooseEffectsSetting, selectEffectsSetting } from '../../../effects/effectsSlice';
import { REDUCED_MOTION_QUERY } from '../../../effects/engine/constants';
import type { EffectsSetting, Point } from '../../../effects/types';
import { getCenter, getRect } from '../../../effects/utils/geometry';
import { useMediaQuery } from '../../../../hooks/useMediaQuery';
import { EFFECTS_DESCRIPTION, EFFECTS_OPTIONS, EFFECTS_TITLE } from './constants';
import { getShownEffectsSetting } from './utils';
import './EffectsControl.css';

/** What a choice of a segment tells. */
export interface EffectsChoice {
  /** The setting chosen. */
  setting: EffectsSetting;
  /** Center of the segment pressed, in CSS pixels of the window. */
  origin: Point;
}

/** What a press of a segment chooses. */
interface ChooseParams {
  /** The segment pressed. */
  segment: Element;
  /** The setting of the segment. */
  setting: EffectsSetting;
}

/** Props of {@link EffectsControl}. */
interface EffectsControlProps {
  /** Called after each choice, such as to play a preview burst from the segment pressed. */
  onChoose?: (choice: EffectsChoice) => void;
}

/**
 * Renders the setting « Effets » of the Settings mockup: its title, its description, then the
 * `SegmentedControl` Plein, Doux and Désactivés, a group of buttons with `aria-pressed` named by
 * the title and described by the description. Before any choice, the segment the effects follow
 * shows pressed: Désactivés when the system asks for less motion, Plein otherwise, live. A press
 * chooses the setting, which the store keeps for the next visit, even on the segment already
 * pressed, and tells where it happened. Must be rendered inside a react-redux `<Provider>`.
 */
export function EffectsControl({ onChoose }: EffectsControlProps) {
  const dispatch = useAppDispatch();
  const setting = useAppSelector(selectEffectsSetting);
  const isReducedMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  const shownSetting = getShownEffectsSetting({ setting, isReducedMotion });
  const titleId = useId();
  const descriptionId = useId();

  const choose = ({ segment, setting: chosen }: ChooseParams) => {
    dispatch(chooseEffectsSetting(chosen));
    onChoose?.({ setting: chosen, origin: getCenter(getRect(segment)) });
  };

  return (
    <div className="effects-control">
      <div>
        <div id={titleId} className="effects-control__title">
          {EFFECTS_TITLE}
        </div>
        <p id={descriptionId} className="effects-control__description">
          {EFFECTS_DESCRIPTION}
        </p>
      </div>
      <div
        className="e-seg"
        role="group"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
      >
        {EFFECTS_OPTIONS.map(option => (
          <button
            key={option.setting}
            type="button"
            aria-pressed={option.setting === shownSetting}
            onClick={event => choose({ segment: event.currentTarget, setting: option.setting })}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
