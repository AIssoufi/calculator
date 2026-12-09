import { isEffectsSetting } from '../../effects/utils/intensity';
import type { EffectsSetting } from '../../effects/types';

/** The settings an account shares between its browsers (decision 0017). */
export interface AccountSettings {
  /** The setting of the effects; `null` while the effects follow the system. */
  effects: EffectsSetting | null;
}

/** Tells whether a value is an object whose fields can be read. */
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Reads the settings of an account from the JSON text the Worker keeps, which the browser and the
 * Worker share: the known settings alone, an unknown value of each read as none.
 *
 * @param text - The text of the column, of any type, since it comes from a request or a session.
 * @returns The settings; `null` for a value that is not the JSON text of an object.
 * @example
 * parseAccountSettings('{"effects":"soft","theme":"dark"}'); // { effects: 'soft' }
 * parseAccountSettings('{"effects":"loud"}'); // { effects: null }
 * parseAccountSettings('[]'); // null
 */
export const parseAccountSettings = (text: unknown): AccountSettings | null => {
  if (typeof text !== 'string') {
    return null;
  }

  let value: unknown;

  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }

  if (!isRecord(value)) {
    return null;
  }

  return { effects: isEffectsSetting(value.effects) ? value.effects : null };
};

/**
 * Writes the settings of an account as the JSON text the Worker keeps, with the known settings
 * alone.
 *
 * @param settings - The settings; a missing or unknown value of one is written as none.
 * @returns The JSON text.
 * @example
 * serializeAccountSettings({ effects: 'off' }); // '{"effects":"off"}'
 */
export const serializeAccountSettings = (settings: Partial<AccountSettings> | null | undefined) =>
  JSON.stringify({
    effects: isEffectsSetting(settings?.effects) ? settings.effects : null
  } satisfies AccountSettings);

/** Parameters of {@link isSameSettings}. */
export interface IsSameSettingsParams {
  /** Settings. */
  settings: AccountSettings;
  /** Other settings. */
  other: AccountSettings;
}

/**
 * Tells whether two sets of settings hold the same values.
 *
 * @returns Whether each setting is the same in both.
 */
export const isSameSettings = ({ settings, other }: IsSameSettingsParams) =>
  settings.effects === other.effects;
