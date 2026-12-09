import type { Dispatch, UnknownAction } from '@reduxjs/toolkit';

import { chooseEffectsSetting } from '../../effects/effectsSlice';
import { EFFECTS_STORAGE_KEY } from '../../effects/constants';
import { createBrowserStorage, createSyncStore } from '../../history/sync/testUtils';
import { showToast } from '../../toast/toastSlice';
import { sessionChecked, signedOut } from '../accountSlice';
import { settingsSyncToggled } from '../actions';
import { TEST_USER } from '../testUtils';
import type { AccountUser } from '../types';
import { SYNCED_SETTINGS_STORAGE_KEY } from './constants';
import { startSettingsSync } from './start';

/** Parameters of {@link createBrowser}. */
interface CreateBrowserParams {
  /** The settings the account keeps; none while their sync is off. @default none */
  settings?: string;
  /** What the storage holds. @default {} */
  items?: Record<string, string>;
}

/** Creates a browser signed in to the account, with a Worker that keeps what it receives. */
const createBrowser = ({ settings, items = {} }: CreateBrowserParams = {}) => {
  const storage = createBrowserStorage(items);
  const { store, startListening } = createSyncStore();
  const user: AccountUser = { ...TEST_USER, ...(settings !== undefined && { settings }) };
  const dispatched: UnknownAction[] = [];
  const send = vi.fn<(settings: string | null) => Promise<void>>(() => Promise.resolve());

  store.dispatch(sessionChecked(user));

  const dispatch: Dispatch<UnknownAction> = action => {
    dispatched.push(action);
    return store.dispatch(action);
  };
  const params = { user, storage, startListening, dispatch, send };

  return { storage, store, dispatched, send, params, user };
};

/** The settings this browser agreed on with the account, as the storage keeps them. */
const readSynced = (storage: ReturnType<typeof createBrowserStorage>) =>
  storage.items.get(SYNCED_SETTINGS_STORAGE_KEY) ?? null;

describe('startSettingsSync', () => {
  it('takes the settings of the account on a browser that never synced', async () => {
    const { storage, dispatched, send, params } = createBrowser({
      settings: '{"effects":"soft"}',
      items: { [EFFECTS_STORAGE_KEY]: 'off' }
    });

    await startSettingsSync(params);

    expect(dispatched).toContainEqual(chooseEffectsSetting('soft'));
    expect(readSynced(storage)).toBe('{"effects":"soft"}');
    expect(send).not.toHaveBeenCalled();
  });

  it('sends the setting changed on this browser since its last sync, the last write winning', async () => {
    const { storage, store, send, params } = createBrowser({
      settings: '{"effects":"soft"}',
      items: { [EFFECTS_STORAGE_KEY]: 'off', [SYNCED_SETTINGS_STORAGE_KEY]: '{"effects":"soft"}' }
    });

    await startSettingsSync(params);

    expect(send).toHaveBeenCalledWith('{"effects":"off"}');
    expect(readSynced(storage)).toBe('{"effects":"off"}');
    expect(store.getState().account.user?.settings).toBe('{"effects":"off"}');
  });

  it('keeps a setting that could not leave for the next check of the session', async () => {
    const { storage, send, params } = createBrowser({
      settings: '{"effects":"soft"}',
      items: { [EFFECTS_STORAGE_KEY]: 'off', [SYNCED_SETTINGS_STORAGE_KEY]: '{"effects":"soft"}' }
    });

    send.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await startSettingsSync(params);

    expect(readSynced(storage)).toBe('{"effects":"soft"}');

    await startSettingsSync(params);

    expect(send).toHaveBeenCalledTimes(2);
    expect(readSynced(storage)).toBe('{"effects":"off"}');
  });

  it('forgets what it agreed on once the sync is off, or once the session ended', async () => {
    const synced = { [SYNCED_SETTINGS_STORAGE_KEY]: '{"effects":"soft"}' };
    const off = createBrowser({ items: synced });
    const ended = createBrowser({ settings: '{"effects":"soft"}', items: synced });

    await startSettingsSync(off.params);
    await startSettingsSync({ ...ended.params, user: null });

    expect(readSynced(off.storage)).toBeNull();
    expect(readSynced(ended.storage)).toBeNull();
    expect(off.send).not.toHaveBeenCalled();
  });

  it('leaves everything as it is when the check of the session failed offline', async () => {
    const { storage, dispatched, send, params } = createBrowser({
      settings: '{"effects":"soft"}',
      items: { [EFFECTS_STORAGE_KEY]: 'off' }
    });

    await startSettingsSync({ ...params, user: undefined });

    expect(dispatched).toEqual([]);
    expect(send).not.toHaveBeenCalled();
    expect(readSynced(storage)).toBeNull();
  });

  it('sends a new choice of the effects at once, and not the one it took from the account', async () => {
    const { store, storage, send, params } = createBrowser({ settings: '{"effects":"soft"}' });

    await startSettingsSync(params);
    expect(send).not.toHaveBeenCalled();

    store.dispatch(chooseEffectsSetting('full'));

    await vi.waitFor(() => expect(send).toHaveBeenCalledWith('{"effects":"full"}'));
    expect(readSynced(storage)).toBe('{"effects":"full"}');
  });

  it('keeps a choice on this browser while the sync is off, and a return to the system', async () => {
    const off = createBrowser();
    const on = createBrowser({ settings: '{"effects":"soft"}' });

    await startSettingsSync(off.params);
    off.store.dispatch(chooseEffectsSetting('full'));
    await startSettingsSync(on.params);
    on.store.dispatch(chooseEffectsSetting(null));
    await Promise.resolve();

    expect(off.send).not.toHaveBeenCalled();
    expect(on.send).not.toHaveBeenCalled();
  });

  it('turns the sync on with the settings of this browser', async () => {
    const { store, storage, send, params } = createBrowser({
      items: { [EFFECTS_STORAGE_KEY]: 'soft' }
    });

    await startSettingsSync(params);
    store.dispatch(settingsSyncToggled(true));

    expect(store.getState().account.user?.settings).toBe('{"effects":"soft"}');
    await vi.waitFor(() => expect(readSynced(storage)).toBe('{"effects":"soft"}'));
    expect(send).toHaveBeenCalledWith('{"effects":"soft"}');
  });

  it('turns the sync off, which clears the settings on the server', async () => {
    const { store, storage, send, params } = createBrowser({ settings: '{"effects":"soft"}' });

    await startSettingsSync(params);
    store.dispatch(settingsSyncToggled(false));

    expect(store.getState().account.user?.settings).toBeUndefined();
    await vi.waitFor(() => expect(send).toHaveBeenCalledWith(null));
    expect(readSynced(storage)).toBeNull();
  });

  it('puts the switch back and says so when the Worker could not keep the change', async () => {
    const { store, dispatched, send, params } = createBrowser({ settings: '{"effects":"soft"}' });

    send.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await startSettingsSync(params);
    store.dispatch(settingsSyncToggled(false));

    await vi.waitFor(() =>
      expect(store.getState().account.user?.settings).toBe('{"effects":"soft"}')
    );
    expect(dispatched.map(action => action.type)).toContain(showToast.type);
    expect(dispatched.find(action => showToast.match(action))?.payload).toMatchObject({
      message: 'Réglage non enregistré',
      tone: 'error'
    });
  });

  it('ignores a switch already in the position asked for, and a signed-out user', async () => {
    const on = createBrowser({ settings: '{"effects":"soft"}' });
    const out = createBrowser();

    await startSettingsSync(on.params);
    on.store.dispatch(settingsSyncToggled(true));
    await startSettingsSync(out.params);
    out.store.dispatch(signedOut());
    out.store.dispatch(settingsSyncToggled(true));
    await Promise.resolve();

    expect(on.send).not.toHaveBeenCalled();
    expect(out.send).not.toHaveBeenCalled();
  });

  it('forgets what it agreed on at the sign-out', async () => {
    const { store, storage, params } = createBrowser({ settings: '{"effects":"soft"}' });

    await startSettingsSync(params);
    expect(readSynced(storage)).toBe('{"effects":"soft"}');

    store.dispatch(signedOut());

    expect(readSynced(storage)).toBeNull();
  });
});
