import { createMemoryStorage } from '../../history/testUtils';
import { createBrowserStorage } from '../../history/sync/testUtils';
import type { SyncStorage } from '../../history/sync/types';
import { SYNCED_SETTINGS_STORAGE_KEY } from './constants';
import { decideSettingsSync, readSyncedSettings, writeSyncedSettings } from './utils';

const SOFT = { effects: 'soft' } as const;
const OFF = { effects: 'off' } as const;
const NONE = { effects: null };

describe('decideSettingsSync', () => {
  it('does nothing while the sync of the settings is off', () => {
    expect(decideSettingsSync({ local: SOFT, synced: null, account: null })).toBe('none');
    expect(decideSettingsSync({ local: SOFT, synced: OFF, account: null })).toBe('none');
  });

  it('takes the settings of the account on a browser that never synced', () => {
    expect(decideSettingsSync({ local: OFF, synced: null, account: SOFT })).toBe('apply');
    expect(decideSettingsSync({ local: NONE, synced: null, account: SOFT })).toBe('apply');
    expect(decideSettingsSync({ local: SOFT, synced: null, account: SOFT })).toBe('apply');
  });

  it('gives its own settings to an account that holds none, unless it holds none either', () => {
    expect(decideSettingsSync({ local: OFF, synced: null, account: NONE })).toBe('send');
    expect(decideSettingsSync({ local: NONE, synced: null, account: NONE })).toBe('none');
  });

  it('sends the settings changed on this browser since it last synced, the last write winning', () => {
    expect(decideSettingsSync({ local: OFF, synced: SOFT, account: SOFT })).toBe('send');
    expect(decideSettingsSync({ local: OFF, synced: SOFT, account: { effects: 'full' } })).toBe(
      'send'
    );
    expect(decideSettingsSync({ local: NONE, synced: SOFT, account: SOFT })).toBe('send');
  });

  it('takes the settings another browser changed since', () => {
    expect(decideSettingsSync({ local: SOFT, synced: SOFT, account: OFF })).toBe('apply');
  });

  it('does nothing when both agree, or when the account holds no setting', () => {
    expect(decideSettingsSync({ local: SOFT, synced: SOFT, account: SOFT })).toBe('none');
    expect(decideSettingsSync({ local: SOFT, synced: SOFT, account: NONE })).toBe('none');
    expect(decideSettingsSync({ local: NONE, synced: NONE, account: NONE })).toBe('none');
  });
});

describe('readSyncedSettings and writeSyncedSettings', () => {
  it('keeps the settings, then forgets them', () => {
    const storage = createBrowserStorage();

    writeSyncedSettings({ storage, settings: SOFT });

    expect(storage.getItem(SYNCED_SETTINGS_STORAGE_KEY)).toBe('{"effects":"soft"}');
    expect(readSyncedSettings(storage)).toEqual(SOFT);

    writeSyncedSettings({ storage, settings: null });

    expect(storage.items.has(SYNCED_SETTINGS_STORAGE_KEY)).toBe(false);
    expect(readSyncedSettings(storage)).toBeNull();
  });

  it('reads none before the first sync, from an unreadable value, or without a storage', () => {
    expect(readSyncedSettings(createBrowserStorage())).toBeNull();
    expect(readSyncedSettings(createBrowserStorage({ [SYNCED_SETTINGS_STORAGE_KEY]: '{' }))).toBe(
      null
    );
    expect(readSyncedSettings(null)).toBeNull();
  });

  it('survives a storage that refuses the reading or the writing', () => {
    const refusing: SyncStorage = {
      getItem: () => {
        throw new Error('refused');
      },
      setItem: () => {
        throw new Error('full');
      },
      removeItem: () => {
        throw new Error('refused');
      }
    };

    expect(readSyncedSettings(refusing)).toBeNull();
    expect(() => writeSyncedSettings({ storage: refusing, settings: SOFT })).not.toThrow();
    expect(() => writeSyncedSettings({ storage: refusing, settings: null })).not.toThrow();
    expect(() => writeSyncedSettings({ storage: null, settings: SOFT })).not.toThrow();
  });

  it('forgets nothing in a storage without removeItem', () => {
    const storage = createMemoryStorage({ [SYNCED_SETTINGS_STORAGE_KEY]: '{"effects":"off"}' });

    writeSyncedSettings({ storage, settings: null });

    expect(readSyncedSettings(storage)).toEqual(OFF);
  });
});
