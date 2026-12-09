import type { SyncStorage } from '../../history/sync/types';
import type { AccountSettings } from '../types';
import { isSameSettings, parseAccountSettings, serializeAccountSettings } from '../utils/settings';
import { SYNCED_SETTINGS_STORAGE_KEY } from './constants';

/**
 * What a browser does with the settings of the account: `send` its own, `apply` those of the
 * account, or `none`.
 */
export type SettingsSyncStep = 'send' | 'apply' | 'none';

/** Parameters of {@link decideSettingsSync}. */
export interface DecideSettingsSyncParams {
  /** The settings of this browser. */
  local: AccountSettings;
  /** The settings this browser last agreed on with the account; `null` before its first sync. */
  synced: AccountSettings | null;
  /** The settings of the account; `null` while their sync is off. */
  account: AccountSettings | null;
}

/**
 * Decides how the settings of a browser and of its account meet, the last write winning: a
 * browser whose settings changed since it last agreed with the account sends them, even over a
 * newer change of another browser, as 0018 accepts for the history; otherwise it takes those of
 * the account. A browser that never synced takes those of the account, or gives its own to an
 * account that holds none.
 *
 * @returns The step to take; `none` while the sync is off, or when both agree.
 * @example
 * decideSettingsSync({ local: { effects: 'off' }, synced: { effects: 'soft' }, account: { effects: 'soft' } });
 * // 'send'
 */
export const decideSettingsSync = ({
  local,
  synced,
  account
}: DecideSettingsSyncParams): SettingsSyncStep => {
  if (account === null) {
    return 'none';
  }

  const hasAccountSetting = account.effects !== null;

  if (synced === null) {
    if (hasAccountSetting) {
      return 'apply';
    }

    return local.effects === null ? 'none' : 'send';
  }

  const hasChangedHere = !isSameSettings({ settings: local, other: synced });

  if (hasChangedHere) {
    return 'send';
  }

  const differsFromAccount = !isSameSettings({ settings: account, other: local });

  return hasAccountSetting && differsFromAccount ? 'apply' : 'none';
};

/**
 * Reads the settings this browser last agreed on with the account.
 *
 * @param storage - The local storage, or `null` when the browser refuses it.
 * @returns The settings; `null` before the first sync, and when the storage refuses the reading.
 */
export const readSyncedSettings = (storage: SyncStorage | null): AccountSettings | null => {
  try {
    return parseAccountSettings(storage?.getItem(SYNCED_SETTINGS_STORAGE_KEY));
  } catch {
    return null;
  }
};

/** Parameters of {@link writeSyncedSettings}. */
export interface WriteSyncedSettingsParams {
  /** The local storage, or `null` when the browser refuses it. */
  storage: SyncStorage | null;
  /** The settings this browser agreed on with the account; `null` forgets them. */
  settings: AccountSettings | null;
}

/**
 * Keeps the settings this browser agreed on with the account, or forgets them once the sync is
 * off or the user signed out, so that the next sync takes those of the account. A storage that
 * refuses the writing leaves them as they were.
 */
export const writeSyncedSettings = ({ storage, settings }: WriteSyncedSettingsParams) => {
  try {
    if (settings) {
      storage?.setItem(SYNCED_SETTINGS_STORAGE_KEY, serializeAccountSettings(settings));
    } else {
      storage?.removeItem?.(SYNCED_SETTINGS_STORAGE_KEY);
    }
  } catch {
    // The storage is full or refused: the next sync decides again from the account.
  }
};
