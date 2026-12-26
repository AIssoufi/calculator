import { SHORTCUTS_KEY_SHORTCUT } from '../constants';
import type { SettingsTexts } from '../texts';
import type { SettingsSection } from '../types';

/** What a button of the header shows and says for a part of the Settings panel. */
export interface SettingsButtonContent {
  /** Name of the button, in the texts of the settings. */
  label: keyof SettingsTexts;
  /** Tooltip in the same texts, which names the shortcut of the button when it has one. */
  title: keyof SettingsTexts;
  /** Shortcut of the button, as `aria-keyshortcuts` names it; none without one. */
  keyShortcut?: string;
  /** Address of the symbol of `index.html` that draws its Lucide icon. */
  iconSymbol: string;
  /** Classes of the button. */
  className: string;
}

/** Class of the icon buttons of the design system. */
const ICON_BUTTON_CLASS = 'e-iconbtn';

/**
 * The buttons of the header, as the Main mockup draws them: « Raccourcis clavier » with the
 * `keyboard` icon and its shortcut `?` in its tooltip, hidden on a phone where the mockups leave it
 * out, then « Réglages » with `settings-2` (design system README, « Iconographie »).
 */
export const SETTINGS_BUTTONS: Readonly<Record<SettingsSection, SettingsButtonContent>> =
  Object.freeze({
    shortcuts: {
      label: 'shortcuts',
      title: 'shortcutsTitle',
      keyShortcut: SHORTCUTS_KEY_SHORTCUT,
      iconSymbol: '#keyboard-icon',
      className: `${ICON_BUTTON_CLASS} settings-button--shortcuts`
    },
    effects: {
      label: 'label',
      title: 'label',
      iconSymbol: '#settings-icon',
      className: `${ICON_BUTTON_CLASS} settings-button--effects`
    }
  });
