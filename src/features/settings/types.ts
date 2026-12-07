import type { SETTINGS_SECTIONS } from './constants';

/**
 * The part of the Settings panel that shows when it opens: the top, from « Réglages », or the list
 * of the shortcuts, from « Raccourcis clavier » and `?` (I27).
 */
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];
