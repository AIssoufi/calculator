import { describe, expect, it, vi } from 'vitest';

import {
  sessionCheckFailed,
  sessionChecked,
  sessionCheckStarted,
  signedOut
} from '../../account/accountSlice';
import { TEST_USER } from '../../account/testUtils';
import { SYNC_STORAGE_KEY } from '../constants';
import { addHistoryEntry, pinHistoryEntry, replaceHistoryEntries } from '../historySlice';
import { createTestEntry } from '../testUtils';
import { createBrowserStorage, createSyncStore } from './testUtils';
import { addHistorySyncTrigger, type SyncStartModule } from './trigger';
import type { SyncStorage } from './types';

/** The state of a sync kept on this device. */
const SYNC_TEXT = '{"version":1,"cursor":5,"pendingIds":[]}';

/** Mocks of the starts of the syncs of the history and of the settings. */
const createSyncStart = () => ({
  startHistorySync: vi.fn<SyncStartModule['startHistorySync']>(),
  startSettingsSync: vi.fn<SyncStartModule['startSettingsSync']>(() => Promise.resolve())
});

/** Creates a store with the trigger, whose loader gives mocks of the starts of the syncs. */
const createTriggeredStore = (storage: SyncStorage | null = createBrowserStorage()) => {
  const { store, startListening } = createSyncStore();
  const syncStart = createSyncStart();
  const load = vi.fn(() => Promise.resolve(syncStart));

  addHistorySyncTrigger({ startListening, storage, load });

  return { store, ...syncStart, load, storage };
};

/** A storage that refuses every reading. */
const REFUSING_STORAGE: SyncStorage = {
  getItem: () => {
    throw new Error('refused');
  },
  setItem: () => undefined
};

describe('addHistorySyncTrigger', () => {
  it('starts the sync of a signed-in user once the Worker answered', async () => {
    const { store, startHistorySync, storage } = createTriggeredStore();

    store.dispatch(sessionChecked(TEST_USER));

    await vi.waitFor(() => expect(startHistorySync).toHaveBeenCalledTimes(1));
    expect(startHistorySync).toHaveBeenCalledWith(
      expect.objectContaining({ user: TEST_USER, storage })
    );
  });

  it('starts the sync of the settings with the same user, ended or not', async () => {
    const { store, startSettingsSync, storage } = createTriggeredStore(
      createBrowserStorage({ [SYNC_STORAGE_KEY]: SYNC_TEXT })
    );

    store.dispatch(sessionChecked(TEST_USER));
    await vi.waitFor(() => expect(startSettingsSync).toHaveBeenCalledTimes(1));
    store.dispatch(sessionChecked(null));
    await vi.waitFor(() => expect(startSettingsSync).toHaveBeenCalledTimes(2));

    expect(startSettingsSync.mock.calls.map(([params]) => params.user)).toEqual([TEST_USER, null]);
    expect(startSettingsSync).toHaveBeenCalledWith(expect.objectContaining({ storage }));
  });

  it('loads nothing for a visitor whose device never synced', async () => {
    const { store, load } = createTriggeredStore();

    store.dispatch(sessionChecked(null));
    store.dispatch(sessionCheckFailed());
    await Promise.resolve();

    expect(load).not.toHaveBeenCalled();
  });

  it('gives back the key of a device that synced once the session ended', async () => {
    const { store, startHistorySync } = createTriggeredStore(
      createBrowserStorage({ [SYNC_STORAGE_KEY]: SYNC_TEXT })
    );

    store.dispatch(sessionChecked(null));

    await vi.waitFor(() =>
      expect(startHistorySync).toHaveBeenCalledWith(expect.objectContaining({ user: null }))
    );
  });

  it('keeps the queue of a device that synced when the check failed offline', async () => {
    const { store, startHistorySync } = createTriggeredStore(
      createBrowserStorage({ [SYNC_STORAGE_KEY]: SYNC_TEXT })
    );

    store.dispatch(sessionCheckFailed());

    await vi.waitFor(() =>
      expect(startHistorySync).toHaveBeenCalledWith(expect.objectContaining({ user: undefined }))
    );
  });

  it('never syncs without a local storage, nor with one that refuses the reading', async () => {
    const withoutStorage = createTriggeredStore(null);
    const refusing = createTriggeredStore(REFUSING_STORAGE);

    withoutStorage.store.dispatch(sessionChecked(TEST_USER));
    refusing.store.dispatch(sessionChecked(null));
    await Promise.resolve();

    expect(withoutStorage.load).not.toHaveBeenCalled();
    expect(refusing.load).not.toHaveBeenCalled();
  });

  it('listens to the answers of the Worker only', async () => {
    const { store, load } = createTriggeredStore(
      createBrowserStorage({ [SYNC_STORAGE_KEY]: SYNC_TEXT })
    );

    store.dispatch(signedOut());
    await Promise.resolve();

    expect(load).not.toHaveBeenCalled();
  });

  it('gives the sync the entries as the page loaded them, before the first change', async () => {
    const loaded = [createTestEntry()];
    const { store, startListening } = createSyncStore(loaded);
    const syncStart = createSyncStart();
    const { startHistorySync } = syncStart;

    addHistorySyncTrigger({
      startListening,
      storage: createBrowserStorage(),
      load: () => Promise.resolve(syncStart)
    });
    store.dispatch(addHistoryEntry({ expression: [], result: '12' }));
    store.dispatch(pinHistoryEntry({ id: loaded[0].id, pinned: true }));
    store.dispatch(sessionChecked(TEST_USER));

    await vi.waitFor(() => expect(startHistorySync).toHaveBeenCalledTimes(1));
    expect(startHistorySync.mock.calls[0][0].loadedEntries).toEqual(loaded);
  });

  it('forgets the entries at a check of the session that starts, and keeps those changed after', async () => {
    const loaded = [createTestEntry()];
    const { store, startListening } = createSyncStore(loaded);
    const syncStart = createSyncStart();
    const { startHistorySync } = syncStart;

    addHistorySyncTrigger({
      startListening,
      storage: createBrowserStorage(),
      load: () => Promise.resolve(syncStart)
    });
    // A visitor computes, then another tab signs in, whose account history the storage gives.
    store.dispatch(addHistoryEntry({ expression: [], result: '12' }));
    store.dispatch(replaceHistoryEntries([]));
    store.dispatch(sessionCheckStarted());
    store.dispatch(sessionChecked(TEST_USER));

    await vi.waitFor(() => expect(startHistorySync).toHaveBeenCalledTimes(1));
    expect(startHistorySync.mock.calls[0][0].loadedEntries).toBeUndefined();

    const other = createSyncStore(loaded);
    const otherStart = createSyncStart();

    addHistorySyncTrigger({
      startListening: other.startListening,
      storage: createBrowserStorage(),
      load: () => Promise.resolve(otherStart)
    });
    other.store.dispatch(sessionCheckStarted());
    other.store.dispatch(addHistoryEntry({ expression: [], result: '12' }));
    other.store.dispatch(sessionChecked(TEST_USER));

    await vi.waitFor(() => expect(otherStart.startHistorySync).toHaveBeenCalledTimes(1));
    expect(otherStart.startHistorySync.mock.calls[0][0].loadedEntries).toEqual(loaded);
  });

  it('gives no entries when the user changed nothing, nor after the sync started', async () => {
    const { store, startHistorySync } = createTriggeredStore();

    store.dispatch(replaceHistoryEntries([createTestEntry()]));
    store.dispatch(sessionChecked(TEST_USER));
    await vi.waitFor(() => expect(startHistorySync).toHaveBeenCalledTimes(1));

    store.dispatch(addHistoryEntry({ expression: [], result: '12' }));
    store.dispatch(sessionChecked(TEST_USER));
    await vi.waitFor(() => expect(startHistorySync).toHaveBeenCalledTimes(2));

    expect(startHistorySync.mock.calls.map(([params]) => params.loadedEntries)).toEqual([
      undefined,
      undefined
    ]);
  });

  it('keeps the entries for the next answer when the chunk fails to load', async () => {
    const { store, startListening } = createSyncStore();
    const syncStart = createSyncStart();
    const { startHistorySync } = syncStart;
    const load = vi
      .fn<() => Promise<SyncStartModule>>()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValue(syncStart);

    addHistorySyncTrigger({ startListening, storage: createBrowserStorage(), load });
    store.dispatch(addHistoryEntry({ expression: [], result: '12' }));
    store.dispatch(sessionChecked(TEST_USER));
    await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    store.dispatch(sessionChecked(TEST_USER));

    await vi.waitFor(() => expect(startHistorySync).toHaveBeenCalledTimes(1));
    expect(startHistorySync.mock.calls[0][0].loadedEntries).toEqual([]);
  });

  it('stops listening once removed', async () => {
    const { store, startListening } = createSyncStore();
    const load = vi.fn(() => Promise.resolve(createSyncStart()));
    const remove = addHistorySyncTrigger({ startListening, storage: createBrowserStorage(), load });

    remove();
    store.dispatch(addHistoryEntry({ expression: [], result: '12' }));
    store.dispatch(sessionChecked(TEST_USER));
    await Promise.resolve();

    expect(load).not.toHaveBeenCalled();
  });

  it('leaves the history as it is when the chunk of the sync fails to load', async () => {
    const { store, startListening } = createSyncStore();
    const load = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')));

    addHistorySyncTrigger({ startListening, storage: createBrowserStorage(), load });
    store.dispatch(sessionChecked(TEST_USER));

    await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    expect(store.getState().history.entries).toEqual([]);
  });
});
