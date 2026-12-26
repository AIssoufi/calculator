/** The parts of the Settings panel that it can open on. */
export const SETTINGS_SECTIONS = Object.freeze(['effects', 'shortcuts'] as const);

/** Identifier of the heading of the list of the shortcuts, as the Settings mockup names it. */
export const SHORTCUTS_SECTION_ID = 'raccourcis';

/** Key that opens the panel on the list of the shortcuts, as `aria-keyshortcuts` names it. */
export const SHORTCUTS_KEY_SHORTCUT = '?';
