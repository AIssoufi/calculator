/** The parts of the Settings panel that it can open on. */
export const SETTINGS_SECTIONS = Object.freeze(['effects', 'shortcuts'] as const);

/** Name of the Settings panel: its title, and the name of the button that opens it. */
export const SETTINGS_LABEL = 'Réglages';

/**
 * Name of the list of the shortcuts: its heading in the panel, and the name of the button that
 * opens the panel on it.
 */
export const SHORTCUTS_LABEL = 'Raccourcis clavier';

/** Identifier of the heading of the list of the shortcuts, as the Settings mockup names it. */
export const SHORTCUTS_SECTION_ID = 'raccourcis';

/** Key that opens the panel on the list of the shortcuts, as `aria-keyshortcuts` names it. */
export const SHORTCUTS_KEY_SHORTCUT = '?';

/**
 * Toast once the Settings panel fails to load, offline or after a deploy, with « Recharger », as
 * « Partage indisponible » for the Share dialog (journal J133).
 */
export const SETTINGS_UNAVAILABLE_TOAST = 'Réglages indisponibles';
