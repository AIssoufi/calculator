import { SETTINGS_LABEL, SHORTCUTS_KEY_SHORTCUT, SHORTCUTS_LABEL } from '../constants';
import type { SettingsSection } from '../types';

/** What a button of the header shows and says for a part of the Settings panel. */
export interface SettingsButtonContent {
  /** Name of the button. */
  label: string;
  /** Tooltip, which names the shortcut of the button when it has one. */
  title: string;
  /** Shortcut of the button, as `aria-keyshortcuts` names it; none without one. */
  keyShortcut?: string;
  /** Outline of its Lucide icon, joined to one path from absolute moves. */
  iconPath: string;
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
      label: SHORTCUTS_LABEL,
      title: `Raccourcis  ${SHORTCUTS_KEY_SHORTCUT}`,
      keyShortcut: SHORTCUTS_KEY_SHORTCUT,
      iconPath:
        'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10',
      className: `${ICON_BUTTON_CLASS} settings-button--shortcuts`
    },
    effects: {
      label: SETTINGS_LABEL,
      title: SETTINGS_LABEL,
      iconPath:
        'M20 7h-9M14 17H5M20 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM10 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
      className: `${ICON_BUTTON_CLASS} settings-button--effects`
    }
  });
