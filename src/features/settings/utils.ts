import { SETTINGS_SECTIONS } from './constants';
import type { SettingsSection } from './types';

/**
 * Tells whether a value is a part of the Settings panel.
 *
 * @param value - Any value, such as the payload of an action.
 * @returns Whether it is `effects` or `shortcuts`.
 * @example isSettingsSection('shortcuts') // true
 */
export const isSettingsSection = (value: unknown): value is SettingsSection =>
  typeof value === 'string' && (SETTINGS_SECTIONS as readonly string[]).includes(value);
