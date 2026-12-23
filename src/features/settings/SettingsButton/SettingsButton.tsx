import { useAppDispatch } from '../../../app/hooks';
import { Icon } from '../../../components/Icon';
import { openSettingsPanel } from '../settingsSlice';
import type { SettingsSection } from '../types';
import { isSettingsSection } from '../utils';
import { SETTINGS_BUTTONS } from './constants';
import './SettingsButton.css';

/** Props of {@link SettingsButton}. */
interface SettingsButtonProps {
  /**
   * The part of the panel the button opens it on: the top for « Réglages », the list of the
   * shortcuts for « Raccourcis clavier ». @default 'effects'
   */
  section?: SettingsSection;
}

/**
 * Renders a button of the header that opens the Settings panel (Main mockup, I27): « Réglages »
 * opens it at the top, « Raccourcis clavier » on the list of the shortcuts, and hides on a phone
 * and in landscape, as the Mobile and Landscape mockups leave it out. Its icon is hidden, its name
 * says what it opens, and its tooltip names its shortcut, if any. Must be rendered inside a
 * react-redux `<Provider>`. An unknown part shows « Réglages », and opens nothing.
 */
export function SettingsButton({ section = 'effects' }: SettingsButtonProps) {
  const dispatch = useAppDispatch();
  const content = isSettingsSection(section) ? SETTINGS_BUTTONS[section] : SETTINGS_BUTTONS.effects;
  const { label, title, keyShortcut, iconSymbol, className } = content;

  const open = () => {
    dispatch(openSettingsPanel(section));
  };

  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      aria-haspopup="dialog"
      aria-keyshortcuts={keyShortcut}
      title={title}
      onClick={open}
    >
      <Icon symbol={iconSymbol} />
    </button>
  );
}
