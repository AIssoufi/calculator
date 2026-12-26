/** Texts of the settings that the page shows before the Settings panel loads. */
export interface SettingsTexts {
  /** Name of the Settings panel: its title, and the name of the button that opens it. */
  label: string;
  /**
   * Name of the list of the shortcuts: its heading in the panel, and the name of the button that
   * opens the panel on it.
   */
  shortcuts: string;
  /** Tooltip of that button, which names its shortcut. */
  shortcutsTitle: string;
  /** Toast once the Settings panel fails to load, offline or after a deploy. */
  unavailableToast: string;
}

/** Texts of the settings in French. */
export const SETTINGS_TEXTS: Readonly<SettingsTexts> = Object.freeze({
  label: 'Réglages',
  shortcuts: 'Raccourcis clavier',
  shortcutsTitle: 'Raccourcis  ?',
  unavailableToast: 'Réglages indisponibles'
});
