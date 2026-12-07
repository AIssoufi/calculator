import type { HistoryStorage } from '../../history/types';
import { EFFECTS_STORAGE_KEY } from '../constants';
import type { EffectsSetting } from '../types';
import { isEffectsSetting } from './intensity';

/**
 * Reads the setting of the effects chosen at an earlier visit. A storage that is missing or refused,
 * and a value that is not a setting, written by hand or by another version, give none: the effects
 * then follow `prefers-reduced-motion`, as before any choice.
 *
 * @param storage - Storage to read, or `null` when the browser gives none.
 * @returns The setting, or `null` to follow the system.
 */
export const readEffectsSetting = (storage: HistoryStorage | null): EffectsSetting | null => {
  try {
    const value = storage?.getItem(EFFECTS_STORAGE_KEY);

    return isEffectsSetting(value) ? value : null;
  } catch {
    return null;
  }
};

/** Parameters of {@link writeEffectsSetting}. */
interface WriteEffectsSettingParams {
  /** Storage to write, or `null` when the browser gives none. */
  storage: HistoryStorage | null;
  /** Setting chosen; anything else is not written. */
  setting: EffectsSetting;
}

/**
 * Keeps the setting of the effects for the next visit. A storage that is missing, full or refused
 * keeps the choice for the visit only.
 *
 * @returns Whether the setting was written.
 */
export const writeEffectsSetting = ({ storage, setting }: WriteEffectsSettingParams): boolean => {
  if (!storage || !isEffectsSetting(setting)) {
    return false;
  }

  try {
    storage.setItem(EFFECTS_STORAGE_KEY, setting);
    return true;
  } catch {
    return false;
  }
};
