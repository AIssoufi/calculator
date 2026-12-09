import type { Dispatch, UnknownAction } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  accountDeleted,
  sessionCheckStarted,
  sessionChecked,
  signedOut
} from '../../account/accountSlice';
import { TEST_USER } from '../../account/testUtils';
import { HISTORY_STORAGE_KEY, SYNC_STORAGE_KEY } from '../constants';
import { addHistoryEntry, deleteHistoryEntry } from '../historySlice';
import { addHistoryListeners, type HistoryStartListening } from '../listeners';
import { createTestEntry, TEST_NOW } from '../testUtils';
import type { HistoryEntry } from '../types';
import { enterAccountHistory } from './accountHistory';
import { SYNC_DELAY_MS } from './constants';
import { createSyncEngine, type CreateSyncEngineParams, type SyncEngine } from './engine';
import { createBrowserStorage, createSyncStore, createWorker, STAMP } from './testUtils';
import { readSyncState } from './utils/storage';
import { getSyncView, retrySync } from './view';

/** The history of the device, put aside at the sign-in. */
const DEVICE_ENTRY = createTestEntry({ result: '7' });

/** Parameters of {@link createDevice}. */
interface CreateDeviceParams {
  /** Whether the Worker confirmed the session. @default true */
  isSignedIn?: boolean;
  /** The entries of the account history on this device. @default [] */
  entries?: HistoryEntry[];
  /**
   * Whether the store writes its history to the storage, as the app does before the sync starts.
   * @default false
   */
  savesHistory?: boolean;
  /** The entries as the page loaded them, before the changes made before the start. @default none */
  loadedEntries?: HistoryEntry[];
}

/** The engines started by a test, stopped after it. */
const engines: SyncEngine[] = [];

/**
 * Creates a device signed in for the first time: its history put aside, a store with the history
 * and the account, a window and a Worker, and starts the engine.
 */
const createDevice = ({
  isSignedIn = true,
  entries = [],
  savesHistory = false,
  loadedEntries
}: CreateDeviceParams = {}) => {
  const storage = createBrowserStorage({
    [HISTORY_STORAGE_KEY]: JSON.stringify({ version: 1, entries: [DEVICE_ENTRY] })
  });

  enterAccountHistory(storage);

  const { store, startListening } = createSyncStore(entries);

  if (savesHistory) {
    addHistoryListeners({
      startListening: startListening as unknown as HistoryStartListening,
      storage
    });
  }

  if (isSignedIn) {
    store.dispatch(sessionChecked(TEST_USER));
  }

  const worker = createWorker();
  const target = new EventTarget() as unknown as CreateSyncEngineParams['target'];
  const onStop = vi.fn();
  const dispatched: UnknownAction[] = [];
  const dispatch: Dispatch<UnknownAction> = action => {
    dispatched.push(action);
    return store.dispatch(action);
  };
  const engine = createSyncEngine({
    storage,
    startListening,
    dispatch,
    getState: store.getState,
    target,
    onStop,
    loadedEntries,
    fetch: worker.fetch,
    now: () => TEST_NOW
  });

  engines.push(engine);

  return { storage, store, worker, target, onStop, dispatched, engine };
};

/** Parameters of {@link fire}. */
interface FireParams {
  /** The window of the engine. */
  target: CreateSyncEngineParams['target'];
  /** The type of the event. */
  type: string;
}

/** Fires an event of the window. */
const fire = ({ target, type }: FireParams) => {
  (target as unknown as EventTarget).dispatchEvent(new Event(type));
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
});

afterEach(() => {
  engines.splice(0).forEach(engine => engine.stop());
  vi.useRealTimers();
});

describe('createSyncEngine', () => {
  it('shows the skeletons of a history never loaded, then the history synced', async () => {
    const { engine, worker, store } = createDevice();
    const fromServer = createTestEntry({ updatedAt: STAMP });

    worker.changes = [fromServer];

    expect(getSyncView()).toEqual({ status: 'syncing', pendingIds: [], hasLoaded: false });

    await engine.requestSync();

    expect(getSyncView()).toEqual({ status: 'synced', pendingIds: [], hasLoaded: true });
    expect(store.getState().history.entries).toEqual([fromServer]);
  });

  it('waits for the session the Worker confirms, without a request', async () => {
    const { engine, worker } = createDevice({ isSignedIn: false });

    await engine.requestSync();

    expect(worker.fetch).not.toHaveBeenCalled();
    expect(getSyncView()?.status).toBe('offline');
  });

  it('queues at once, then sends, the changes made before it started', async () => {
    const kept = createTestEntry({ result: '1' });
    const loaded = createTestEntry({ result: '2' });
    const noted = { ...loaded, note: 'TVA', updatedAt: TEST_NOW + 1 };
    const added = createTestEntry({ result: '12' });
    const { engine, worker } = createDevice({
      entries: [added, noted, kept],
      loadedEntries: [loaded, kept]
    });

    expect(getSyncView()?.pendingIds).toEqual([added.id, noted.id]);

    await engine.requestSync();

    expect(worker.received).toEqual([[added, noted]]);
    expect(getSyncView()).toMatchObject({ status: 'synced', pendingIds: [] });
  });

  it('queues nothing when the user changed nothing before it started', () => {
    const entry = createTestEntry();

    createDevice({ entries: [entry], loadedEntries: [entry] });
    expect(getSyncView()?.pendingIds).toEqual([]);

    createDevice({ entries: [entry] });
    expect(getSyncView()?.pendingIds).toEqual([]);

    createDevice({ entries: [entry], loadedEntries: [{ ...entry }] });
    expect(getSyncView()?.pendingIds).toEqual([]);
  });

  it('queues the deletions made before it started, not the entries the cap dropped', () => {
    const deleted = createTestEntry();
    const dropped = createTestEntry();
    const { storage } = createDevice({
      entries: [{ ...deleted, deletedAt: TEST_NOW + 1, updatedAt: TEST_NOW + 1 }],
      loadedEntries: [deleted, dropped]
    });

    expect(readSyncState(storage)?.pendingIds).toEqual([deleted.id]);
  });

  it('sends a run of changes together, once the user stops for SYNC_DELAY_MS', async () => {
    const { store, worker, storage } = createDevice();

    store.dispatch(addHistoryEntry({ expression: [], result: '1' }));
    await vi.advanceTimersByTimeAsync(SYNC_DELAY_MS / 2);
    store.dispatch(addHistoryEntry({ expression: [], result: '2' }));

    const ids = store.getState().history.entries.map(entry => entry.id);

    expect(getSyncView()?.pendingIds).toEqual([...ids].reverse());
    await vi.advanceTimersByTimeAsync(SYNC_DELAY_MS - 1);
    expect(worker.received).toEqual([]);

    await vi.advanceTimersByTimeAsync(1);
    await vi.waitFor(() => expect(getSyncView()?.status).toBe('synced'));

    expect(worker.received.map(changes => changes.map(entry => entry.id).sort())).toEqual([
      [...ids].sort()
    ]);
    expect(readSyncState(storage)?.pendingIds).toEqual([]);
  });

  it('keeps the queue offline, says so, and sends it once the network is back', async () => {
    const { store, worker, target, engine } = createDevice();

    worker.isOffline = true;
    store.dispatch(addHistoryEntry({ expression: [], result: '1' }));
    await engine.requestSync();

    expect(getSyncView()).toMatchObject({ status: 'offline', pendingIds: [expect.any(String)] });

    worker.isOffline = false;
    fire({ target, type: 'online' });
    await vi.waitFor(() => expect(getSyncView()?.status).toBe('synced'));

    expect(worker.received).toHaveLength(1);
    expect(getSyncView()?.pendingIds).toEqual([]);
  });

  it('leaves the pill as it is while the Worker checks the session', async () => {
    const { engine, worker, store } = createDevice();

    await engine.requestSync();
    store.dispatch(sessionCheckStarted());
    await engine.requestSync();

    expect(worker.reads).toBe(1);
    expect(getSyncView()?.status).toBe('synced');
  });

  it('says offline as soon as the window says so', () => {
    const { target } = createDevice();

    fire({ target, type: 'offline' });

    expect(getSyncView()?.status).toBe('offline');
  });

  it('checks the session again once on a 401, and shows the sync as failed', async () => {
    const { engine, worker, dispatched } = createDevice();

    worker.status = 401;
    await engine.requestSync();
    await engine.requestSync();

    expect(getSyncView()?.status).toBe('failed');
    expect(dispatched.filter(action => sessionCheckStarted.match(action))).toHaveLength(1);
  });

  it('shows a sync that the Worker refused as failed, and syncs again from « Réessayer »', async () => {
    const { engine, worker } = createDevice();

    worker.status = 500;
    await engine.requestSync();

    expect(getSyncView()?.status).toBe('failed');

    worker.status = 200;
    retrySync();
    await vi.waitFor(() => expect(getSyncView()?.status).toBe('synced'));
  });

  it('syncs again when the window comes back in focus', async () => {
    const { engine, worker, target } = createDevice();

    await engine.requestSync();
    fire({ target, type: 'focus' });
    await vi.waitFor(() => expect(worker.reads).toBe(2));
  });

  it('gives the key back to the history of the device at the sign-out', () => {
    const { store, storage, onStop } = createDevice({ entries: [createTestEntry()] });

    store.dispatch(signedOut());

    expect(onStop).toHaveBeenCalledTimes(1);
    expect(getSyncView()).toBeNull();
    expect(readSyncState(storage)).toBeNull();
    expect(store.getState().history.entries.map(entry => entry.id)).toEqual([DEVICE_ENTRY.id]);
  });

  it('gives the key back once the account is deleted too', () => {
    const { store, onStop } = createDevice();

    store.dispatch(accountDeleted());

    expect(onStop).toHaveBeenCalledTimes(1);
    expect(store.getState().history.entries.map(entry => entry.id)).toEqual([DEVICE_ENTRY.id]);
  });

  it('stops without touching the histories when another tab signed out', () => {
    const { storage, target, onStop, store } = createDevice({ entries: [createTestEntry()] });
    const before = store.getState().history.entries;

    storage.removeItem(SYNC_STORAGE_KEY);
    (target as unknown as EventTarget).dispatchEvent(
      new StorageEvent('storage', { key: SYNC_STORAGE_KEY })
    );

    expect(onStop).toHaveBeenCalledTimes(1);
    expect(getSyncView()).toBeNull();
    expect(store.getState().history.entries).toBe(before);
  });

  it('shows the queue another tab changed, and ignores its other keys', () => {
    const { storage, target, onStop } = createDevice();
    const pendingState = '{"version":1,"cursor":0,"pendingIds":["other-tab"]}';

    storage.setItem(SYNC_STORAGE_KEY, pendingState);
    (target as unknown as EventTarget).dispatchEvent(
      new StorageEvent('storage', { key: 'calculator.effects' })
    );

    expect(getSyncView()?.pendingIds).toEqual([]);

    (target as unknown as EventTarget).dispatchEvent(
      new StorageEvent('storage', { key: SYNC_STORAGE_KEY })
    );

    expect(getSyncView()?.pendingIds).toEqual(['other-tab']);
    expect(onStop).not.toHaveBeenCalled();
  });

  it('queues and sends the calculations imported from the device', async () => {
    const { engine, worker, store } = createDevice();

    await engine.importEntries([DEVICE_ENTRY]);

    expect(store.getState().history.entries).toEqual([DEVICE_ENTRY]);
    expect(worker.received).toEqual([[DEVICE_ENTRY]]);
    expect(getSyncView()?.pendingIds).toEqual([]);
  });

  it('queues only the calculation added after a sync wrote the history of the tab', async () => {
    const { engine, worker, store, storage } = createDevice({ savesHistory: true });

    // A change of another device, which the sync writes to the storage and to the store.
    worker.changes = [createTestEntry({ result: '9', updatedAt: STAMP })];
    await engine.requestSync();
    store.dispatch(addHistoryEntry({ expression: [], result: '1' }));

    const [added] = store.getState().history.entries;

    expect(readSyncState(storage)?.pendingIds).toEqual([added.id]);
  });

  it('queues no change that leaves the entries as they were', async () => {
    const entry = createTestEntry();
    const { store, storage } = createDevice({ entries: [entry] });

    store.dispatch(deleteHistoryEntry('missing'));
    await vi.advanceTimersByTimeAsync(SYNC_DELAY_MS);

    expect(readSyncState(storage)?.pendingIds).toEqual([]);
  });

  it('listens to nothing once stopped, and stops once', async () => {
    const { engine, worker, target, onStop, store } = createDevice();

    engine.stop();
    engine.stop();
    fire({ target, type: 'focus' });
    store.dispatch(addHistoryEntry({ expression: [], result: '1' }));
    await vi.advanceTimersByTimeAsync(SYNC_DELAY_MS);
    await engine.requestSync();

    expect(onStop).toHaveBeenCalledTimes(1);
    expect(worker.fetch).not.toHaveBeenCalled();
    expect(getSyncView()).toBeNull();
  });
});
