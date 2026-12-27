import type { TextsByLanguage } from '../../language/language';

/** Texts of the header of the Settings panel, besides its title. */
export interface SettingsPanelTexts {
  /** Name of the button that closes the panel. */
  close: string;
}

/** Texts of the header of the panel, « Fermer » as in the Settings mockup. */
export const SETTINGS_PANEL_TEXTS: TextsByLanguage<SettingsPanelTexts> = Object.freeze({
  fr: { close: 'Fermer' },
  en: { close: 'Close' }
});
