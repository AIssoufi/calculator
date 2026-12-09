import { useId } from 'react';

import { useAppDispatch } from '../../../../app/hooks';
import { settingsSyncToggled } from '../../actions';
import { ACCOUNT_PAGE_TEXTS } from '../constants';
import '../../../../styles/switch.css';
import './SettingsSyncSwitch.css';

/** Props of {@link SettingsSyncSwitch}. */
interface SettingsSyncSwitchProps {
  /** Whether the account syncs its settings, which it keeps only then. @default false */
  isOn?: boolean;
}

/**
 * Renders « Synchroniser aussi les réglages » (Account mockup) and its hint « Effets identiques sur
 * tous vos appareils. », with the switch of the design system: a press anywhere on the line turns
 * the sync of the settings of the account on, with those of this browser, or off, which clears
 * them on the server. Must be rendered inside a react-redux `<Provider>`.
 */
export function SettingsSyncSwitch({ isOn = false }: SettingsSyncSwitchProps) {
  const dispatch = useAppDispatch();
  const labelId = useId();
  const hintId = useId();

  const toggle = () => {
    dispatch(settingsSyncToggled(!isOn));
  };

  return (
    <label className="account-setting">
      <span className="account-setting__text">
        <span id={labelId} className="account-setting__label">
          {ACCOUNT_PAGE_TEXTS.settingsSync}
        </span>
        <span id={hintId} className="account-setting__hint">
          {ACCOUNT_PAGE_TEXTS.settingsSyncHint}
        </span>
      </span>
      <button
        type="button"
        role="switch"
        className="e-switch"
        aria-checked={isOn}
        aria-labelledby={labelId}
        aria-describedby={hintId}
        onClick={toggle}
      />
    </label>
  );
}
