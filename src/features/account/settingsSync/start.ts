import { type Dispatch, isAnyOf, type UnknownAction } from '@reduxjs/toolkit';

import { chooseEffectsSetting } from '../../effects/effectsSlice';
import { isEffectsSetting } from '../../effects/utils/intensity';
import { readEffectsSetting } from '../../effects/utils/storage';
import type { SyncStartListening } from '../../history/sync/engine';
import type { SyncStorage } from '../../history/sync/types';
import { showToast } from '../../toast/toastSlice';
import { accountDeleted, accountSettingsChanged, signedOut } from '../accountSlice';
import { settingsSyncToggled } from '../actions';
import type { AccountSettings, AccountUser } from '../types';
import { isSameSettings, parseAccountSettings, serializeAccountSettings } from '../utils/settings';
import { SETTINGS_SYNC_FAILED_TOAST } from './constants';
import { decideSettingsSync, readSyncedSettings, writeSyncedSettings } from './utils';

/** Parameters of {@link startSettingsSync}. */
export interface StartSettingsSyncParams {
  /**
   * The user the check of the session gave; `null` once the session ended; `undefined` when the
   * check failed, offline, which leaves the settings as they are.
   */
  user: AccountUser | null | undefined;
  /** The local storage, or `null` when the browser refuses it. */
  storage: SyncStorage | null;
  /** `startListening` of the listener middleware of the store. */
  startListening: SyncStartListening;
  /** `dispatch` of the store. */
  dispatch: Dispatch<UnknownAction>;
  /**
   * Keeps the JSON text of the settings in the account, or clears them with `null`.
   * @throws Error when the network fails or the Worker refuses.
   */
  send: (settings: string | null) => Promise<void>;
}

/** The store the sync of the settings listens to, and how to stop listening to it. */
const sync: {
  /** The parameters of the last start; `null` before the first. */
  params: StartSettingsSyncParams | null;
  /** Removes the listeners from the store; `null` before the first start. */
  removeListeners: (() => void) | null;
} = { params: null, removeListeners: null };

/** Parameters of {@link sendSettings}. */
interface SendSettingsParams {
  /** The parameters of the sync. */
  params: StartSettingsSyncParams;
  /** The settings of this browser, to keep in the account. */
  settings: AccountSettings;
}

/**
 * Sends the settings of this browser to the account; once kept, this browser agrees with it.
 *
 * @throws Error when the network fails or the Worker refuses.
 */
const sendSettings = async ({ params, settings }: SendSettingsParams) => {
  const text = serializeAccountSettings(settings);

  await params.send(text);
  writeSyncedSettings({ storage: params.storage, settings });
  params.dispatch(accountSettingsChanged(text));
};

/** Takes the settings of the account on this browser, which agrees with it from now on. */
const applySettings = ({ params, settings }: SendSettingsParams) => {
  writeSyncedSettings({ storage: params.storage, settings });
  params.dispatch(chooseEffectsSetting(settings.effects));
};

/** Reads the settings of this browser, as the effects listener stores them. */
const readLocalSettings = (storage: SyncStorage | null): AccountSettings => ({
  effects: readEffectsSetting(storage)
});

/** Syncs the settings of this browser with those of the account the session gave. */
const syncWithAccount = async (params: StartSettingsSyncParams & { user: AccountUser }) => {
  const account = parseAccountSettings(params.user.settings);

  if (account === null) {
    // The sync is off, maybe from another browser: the next one on takes the settings of the account.
    writeSyncedSettings({ storage: params.storage, settings: null });
    return;
  }

  const local = readLocalSettings(params.storage);
  const step = decideSettingsSync({ local, synced: readSyncedSettings(params.storage), account });

  if (step === 'apply') {
    applySettings({ params, settings: account });
  } else if (step === 'send') {
    try {
      await sendSettings({ params, settings: local });
    } catch {
      // The settings of this browser stay ahead of the account, and leave at the next check.
    }
  }
};

/** Adds the listeners of the sync of the settings to the store of the parameters. */
const addSettingsListeners = ({ startListening }: StartSettingsSyncParams) => {
  const removeChoice = startListening({
    actionCreator: chooseEffectsSetting,
    effect: async ({ payload }, listenerApi) => {
      const params = sync.params;

      if (!params) {
        return;
      }

      const isOn = parseAccountSettings(listenerApi.getState().account.user?.settings) !== null;
      // A return to the system, which no control offers, stays on this browser.
      const isSyncedChoice = isOn && isEffectsSetting(payload);

      if (!isSyncedChoice) {
        return;
      }

      const settings = { effects: payload };
      const synced = readSyncedSettings(params.storage);
      const isAgreed = synced !== null && isSameSettings({ settings, other: synced });

      if (isAgreed) {
        return;
      }

      try {
        await sendSettings({ params, settings });
      } catch {
        // The choice stays ahead of the account, and leaves at the next check of the session.
      }
    }
  });

  const removeToggle = startListening({
    actionCreator: settingsSyncToggled,
    effect: async ({ payload: isOn }, listenerApi) => {
      const params = sync.params;
      const user = listenerApi.getState().account.user;

      if (!params || !user) {
        return;
      }

      const previous = user.settings ?? null;
      const wasOn = parseAccountSettings(previous) !== null;

      if (isOn === wasOn) {
        return;
      }

      const settings = isOn ? readLocalSettings(params.storage) : null;
      const text = settings ? serializeAccountSettings(settings) : null;

      // The switch moves at once, and comes back if the Worker could not keep the change.
      params.dispatch(accountSettingsChanged(text));

      try {
        await params.send(text);
        writeSyncedSettings({ storage: params.storage, settings });
      } catch {
        params.dispatch(accountSettingsChanged(previous));
        params.dispatch(showToast({ message: SETTINGS_SYNC_FAILED_TOAST, tone: 'error' }));
      }
    }
  });

  const removeLeaving = startListening({
    matcher: isAnyOf(signedOut, accountDeleted),
    effect: () => {
      writeSyncedSettings({ storage: sync.params?.storage ?? null, settings: null });
    }
  });

  return () => {
    removeChoice();
    removeToggle();
    removeLeaving();
  };
};

/**
 * Starts the sync of the settings of the account (decision 0017), or syncs them again, at each
 * check of the session: once « Synchroniser aussi les réglages » is on, a browser whose setting of
 * the effects changed since it last synced sends it, and the others take it at their next check,
 * the last write winning. A change of the setting leaves at once, and the switch turns the sync on
 * with the settings of this browser, or off, which clears them on the server (privacy page). An
 * ended session forgets what this browser agreed on, so that the next account starts afresh.
 *
 * @param params - The user, the storage, the store and the request to the Worker.
 * @returns Once the settings synced, whatever the outcome: those that could not leave wait.
 */
export const startSettingsSync = async (params: StartSettingsSyncParams) => {
  const isNewStore = sync.params?.startListening !== params.startListening;

  if (isNewStore) {
    sync.removeListeners?.();
    sync.removeListeners = addSettingsListeners(params);
  }

  sync.params = params;

  const { user, storage } = params;

  if (user === null) {
    writeSyncedSettings({ storage, settings: null });
    return;
  }

  if (user) {
    await syncWithAccount({ ...params, user });
  }
};
