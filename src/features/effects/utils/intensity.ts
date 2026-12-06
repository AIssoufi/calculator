import { EFFECTS_INTENSITIES } from '../constants';
import type { EffectsSetting } from '../types';

/**
 * Tells whether a value is a setting of the effects: `full`, `soft` or `off`.
 *
 * @param value - Any value, such as one read from storage.
 * @returns Whether it is one of the three settings.
 */
export const isEffectsSetting = (value: unknown): value is EffectsSetting =>
  typeof value === 'string' && Object.hasOwn(EFFECTS_INTENSITIES, value);

/**
 * Gives the intensity of the engines for a setting.
 *
 * @param setting - Setting chosen, or `null` while the effects follow the system.
 * @returns 1, 0.4 or 0; `null` when the engines follow `prefers-reduced-motion`.
 *
 * @example
 * getSettingIntensity('soft'); // 0.4
 * getSettingIntensity(null); // null
 */
export const getSettingIntensity = (setting: EffectsSetting | null): number | null =>
  isEffectsSetting(setting) ? EFFECTS_INTENSITIES[setting] : null;
