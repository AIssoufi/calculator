import type { Dispatch, UnknownAction } from '@reduxjs/toolkit';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { sessionChecked } from '../../account/accountSlice';
import { TEST_USER } from '../../account/testUtils';
import { HISTORY_STORAGE_KEY, SYNC_STORAGE_KEY } from '../constants';
import { replaceHistoryEntries } from '../historySlice';
import { createTestEntry, TEST_NOW } from '../testUtils';
import type { HistoryEntry } from '../types';
import { historyImportOpened } from '../viewSlice';
import { enterAccountHistory } from './accountHistory';
import { DEVICE_HISTORY_STORAGE_KEY, IMPORT_OFFERED_STORAGE_KEY } from './constants';
import type { CreateSyncEngineParams } from './engine';
import {
  countImport,
  declineImport,
  importDeviceHistory,
  readImportOffer,
  startHistorySync,
  type StartHistorySyncParams
} from './start';
import { createBrowserStorage, createSyncStore, createWorker } from './testUtils';
import { getSyncView } from './view';

/** The calculations of the device, newest first, one with a note. */
const DEVICE_ENTRIES = [
  createTestEntry({ createdAt: TEST_NOW, updatedAt: TEST_NOW, note: 'TVA' }),
  createTestEntry({ createdAt: TEST_NOW - 1, updatedAt: TEST_NOW - 1 })
];

/** Parameters of {@link createDevice}. */
interface CreateDeviceParams {
  /** The calculations of the device before the sign-in. @default DEVICE_ENTRIES */
  deviceEntries?: HistoryEntry[];
  /** What the storage holds besides. @default {} */
  items?: Record<string, string>;
}

/** The start parameters of the last device, to stop its sync after each test. */
let lastParams: StartHistorySyncParams | null = null;

/** Creates a device whose Worker confirmed the session, and the parameters of the start. */
const createDevice = ({ deviceEntries = DEVICE_ENTRIES, items = {} }: CreateDeviceParams = {}) => {
  const storage = createBrowserStorage({
    [HISTORY_STORAGE_KEY]: JSON.stringify({ version: 1, entries: deviceEntries }),
    ...items
  });
  const { store, startListening } = createSyncStore(deviceEntries);
  const worker = createWorker();
  const dispatched: UnknownAction[] = [];
  const dispatch: Dispatch<UnknownAction> = action => {
    dispatched.push(action);
    return store.dispatch(action);
  };

  store.dispatch(sessionChecked(TEST_USER));

  const params: StartHistorySyncParams = {
    user: TEST_USER,
    storage,
    startListening,
    dispatch,
    getState: store.getState,
    target: new EventTarget() as unknown as CreateSyncEngineParams['target'],
    fetch: worker.fetch,
    now: () => TEST_NOW
  };

  lastParams = params;

  return { storage, store, worker, dispatched, params };
};

/** Tells whether the actions opened the import. */
const opensImport = (actions: UnknownAction[]) =>
  actions.some(action => historyImportOpened.match(action));

afterEach(() => {
  if (lastParams) {
    startHistorySync({ ...lastParams, user: null });
    lastParams = null;
  }
});

describe('startHistorySync', () => {
  it('puts the history of the device aside, syncs, and offers the import', async () => {
    const { storage, store, worker, dispatched, params } = createDevice();

    startHistorySync(params);

    expect(store.getState().history.entries).toEqual([]);
    expect(storage.items.has(DEVICE_HISTORY_STORAGE_KEY)).toBe(true);
    expect(opensImport(dispatched)).toBe(true);
    expect(store.getState().historyView.isImportOpen).toBe(true);
    await vi.waitFor(() => expect(getSyncView()?.status).toBe('synced'));
    expect(worker.reads).toBe(1);
  });

  it('sends the changes made before the start on a device that holds the account history', async () => {
    const [added, loaded] = DEVICE_ENTRIES;
    const { worker, dispatched, params } = createDevice({
      items: { [SYNC_STORAGE_KEY]: '{"version":1,"cursor":5,"pendingIds":[]}' }
    });

    startHistorySync({ ...params, loadedEntries: [loaded] });

    await vi.waitFor(() => expect(getSyncView()?.status).toBe('synced'));
    expect(worker.received).toEqual([[added]]);
    expect(opensImport(dispatched)).toBe(false);
  });

  it('leaves the changes made before the first sign-in of a device to its import', async () => {
    const { worker, dispatched, params } = createDevice();

    startHistorySync({ ...params, loadedEntries: [DEVICE_ENTRIES[1]] });

    expect(getSyncView()?.pendingIds).toEqual([]);
    expect(opensImport(dispatched)).toBe(true);
    await vi.waitFor(() => expect(getSyncView()?.status).toBe('synced'));
    expect(worker.received).toEqual([]);
  });

  it('offers the import once per device', () => {
    const { dispatched, params } = createDevice({
      items: { [IMPORT_OFFERED_STORAGE_KEY]: '1' }
    });

    startHistorySync(params);

    expect(opensImport(dispatched)).toBe(false);
  });

  it('offers no import of a device that holds no calculation', () => {
    const { dispatched, params } = createDevice({ deviceEntries: [] });

    startHistorySync(params);

    expect(opensImport(dispatched)).toBe(false);
  });

  it('syncs again with the engine that runs, without offering the import twice', async () => {
    const { worker, dispatched, params } = createDevice();

    startHistorySync(params);
    await vi.waitFor(() => expect(worker.reads).toBe(1));
    startHistorySync(params);
    await vi.waitFor(() => expect(worker.reads).toBe(2));

    expect(dispatched.filter(action => historyImportOpened.match(action))).toHaveLength(1);
  });

  it('gives the key back to the history of the device once the session ended', () => {
    const { storage, store, params } = createDevice();

    startHistorySync(params);
    startHistorySync({ ...params, user: null });

    expect(storage.items.has(SYNC_STORAGE_KEY)).toBe(false);
    expect(getSyncView()).toBeNull();
    expect(store.getState().history.entries.map(entry => entry.id)).toEqual(
      DEVICE_ENTRIES.map(entry => entry.id)
    );
  });

  it('gives the key back after a reload that ended the session, with no engine running', async () => {
    const { storage, store, params } = createDevice();

    // The key holds an account history, as on a page of a signed-in user loaded again.
    enterAccountHistory(storage);
    store.dispatch(replaceHistoryEntries([]));
    vi.resetModules();

    const { startHistorySync: startAfterReload } = await import('./start');

    startAfterReload({ ...params, user: null });

    expect(storage.items.has(SYNC_STORAGE_KEY)).toBe(false);
    expect(store.getState().history.entries).toHaveLength(DEVICE_ENTRIES.length);
  });

  it('does nothing for an ended session on a device that never synced', () => {
    const { storage, dispatched, params } = createDevice();

    startHistorySync({ ...params, user: null });

    expect(dispatched).toEqual([]);
    expect(storage.items.has(DEVICE_HISTORY_STORAGE_KEY)).toBe(false);
  });

  it('keeps the queue of a check that failed offline, without a request', () => {
    const { worker, params } = createDevice();

    startHistorySync({ ...params, user: undefined });

    expect(worker.fetch).not.toHaveBeenCalled();
  });
});

describe('the import of the history of the device', () => {
  it('offers the calculations of the device and counts their notes', () => {
    const { params } = createDevice();

    startHistorySync(params);

    expect(readImportOffer()).toEqual({ entries: DEVICE_ENTRIES, entryCount: 2, noteCount: 1 });
  });

  it('adds the calculations the account lacks, sends them and counts them', async () => {
    const known = DEVICE_ENTRIES[1];
    const { storage, store, worker, params } = createDevice();

    worker.changes = [known];
    startHistorySync(params);
    await vi.waitFor(() => expect(store.getState().history.entries).toEqual([known]));

    const result = await importDeviceHistory();

    expect(result).toEqual({ entryCount: 1, noteCount: 1, isPending: false });
    expect(store.getState().history.entries).toEqual(DEVICE_ENTRIES);
    expect(worker.received.flat().map(entry => entry.id)).toEqual([DEVICE_ENTRIES[0].id]);
    expect(storage.items.get(IMPORT_OFFERED_STORAGE_KEY)).toBe('1');
  });

  it('says that the calculations it added wait for the network', async () => {
    const { worker, params } = createDevice();

    startHistorySync(params);
    await vi.waitFor(() => expect(worker.fetch).toHaveBeenCalled());
    worker.isOffline = true;

    await expect(importDeviceHistory()).resolves.toEqual({
      entryCount: 2,
      noteCount: 1,
      isPending: true
    });
  });

  it('says that the calculations it added wait after an error of the Worker', async () => {
    const { worker, params } = createDevice();

    startHistorySync(params);
    await vi.waitFor(() => expect(worker.fetch).toHaveBeenCalled());
    worker.status = 500;

    await expect(importDeviceHistory()).resolves.toMatchObject({ isPending: true });
  });

  it('remembers a declined import, and keeps the calculations on the device', () => {
    const { storage, params } = createDevice();

    startHistorySync(params);

    const deviceText = storage.items.get(DEVICE_HISTORY_STORAGE_KEY);

    declineImport();

    expect(storage.items.get(IMPORT_OFFERED_STORAGE_KEY)).toBe('1');
    expect(deviceText).toContain(DEVICE_ENTRIES[1].id);
    expect(storage.items.get(DEVICE_HISTORY_STORAGE_KEY)).toBe(deviceText);
  });

  it('offers nothing once the import was answered, in another tab too', () => {
    const { storage, params } = createDevice();

    startHistorySync(params);
    // Another tab of the browser answers while the dialog of this one loads.
    storage.setItem(IMPORT_OFFERED_STORAGE_KEY, '1');

    expect(readImportOffer()).toEqual({ entries: [], entryCount: 0, noteCount: 0 });
  });

  it('imports nothing while no account history syncs', async () => {
    createDevice();
    lastParams = null;

    await expect(importDeviceHistory()).resolves.toEqual({
      entryCount: 0,
      noteCount: 0,
      isPending: false
    });
  });
});

describe('countImport', () => {
  it('counts the calculations and those with a note', () => {
    expect(countImport(DEVICE_ENTRIES)).toEqual({ entryCount: 2, noteCount: 1 });
  });

  it('counts nothing in an empty list', () => {
    expect(countImport([])).toEqual({ entryCount: 0, noteCount: 0 });
  });
});
