import {
  type Dispatch,
  isAnyOf,
  type TypedStartListening,
  type UnknownAction
} from '@reduxjs/toolkit';

import {
  accountDeleted,
  type AccountSliceState,
  sessionCheckStarted,
  signedOut
} from '../../account/accountSlice';
import { type HistorySliceState, replaceHistoryEntries } from '../historySlice';
import type { HistoryEntry } from '../types';
import { isUserHistoryChange } from '../utils/actions';
import { readHistory, writeHistory } from '../utils/storage';
import { leaveAccountHistory } from './accountHistory';
import type { Fetch } from './api';
import { SYNC_STORAGE_KEY } from '../constants';
import { SYNC_DELAY_MS } from './constants';
import { runSync, type SyncOutcome } from './runSync';
import type { SyncState, SyncStorage } from './types';
import { addPendingIds, findChangedIds } from './utils/queue';
import { readSyncState, writeSyncState } from './utils/storage';
import { setSyncRetry, setSyncView, type SyncStatus } from './view';

/** Part of the root state that the engine of the sync reads. */
export interface SyncListenerState {
  /** State of the history slice. */
  history: HistorySliceState;
  /** State of the account slice. */
  account: AccountSliceState;
}

/** `startListening` of the listener middleware of the store, typed for the engine. */
export type SyncStartListening = TypedStartListening<SyncListenerState>;

/** Parameters of {@link createSyncEngine}. */
export interface CreateSyncEngineParams {
  /** The local storage, or `null` when the browser refuses it: the sync then runs in memory. */
  storage: SyncStorage | null;
  /** `startListening` of the listener middleware of the store. */
  startListening: SyncStartListening;
  /** `dispatch` of the store. */
  dispatch: Dispatch<UnknownAction>;
  /** `getState` of the store. */
  getState: () => SyncListenerState;
  /**
   * The window, whose `online` and `offline` events tell the state of the network, whose `focus`
   * events tell that the user may come back from another device, and whose `storage` events that
   * another tab changed the queue or signed out.
   */
  target: Pick<Window, 'addEventListener' | 'removeEventListener'>;
  /** Called once the engine stopped, so that the next sign-in starts another one. */
  onStop: () => void;
  /**
   * The entries as the page loaded them, kept at the first change the user made before the sync
   * started: the engine queues the entries changed since at once. None when the user changed
   * nothing. @default none
   */
  loadedEntries?: readonly HistoryEntry[];
  /** The `fetch` to call. @default the `fetch` of the window */
  fetch?: Fetch;
  /** Gives the current time. @default `Date.now` */
  now?: () => number;
}

/** The engine of the sync of the account history on this device. */
export interface SyncEngine {
  /**
   * Syncs now, or once more after the sync on its way; nothing while the session is not
   * confirmed, which a network back online checks again.
   */
  requestSync: () => Promise<void>;
  /** Stops the engine, and gives the key of the history back to the history of the device. */
  leave: () => void;
  /** Stops the engine and leaves the histories as they are, as when another tab signed out. */
  stop: () => void;
  /**
   * Replaces the entries with these, which hold calculations imported from the device, queues those
   * that changed, and syncs.
   */
  importEntries: (entries: readonly HistoryEntry[]) => Promise<void>;
}

/** The status of the pill after a sync. */
const STATUS_AFTER: Record<SyncOutcome, SyncStatus> = {
  synced: 'synced',
  offline: 'offline',
  failed: 'failed',
  signedOut: 'failed'
};

/**
 * Creates the engine of the sync of the account history (0018), which the store starts once the
 * user signed in: each change of the user joins the queue and syncs after `SYNC_DELAY_MS`, so
 * that a run of changes leaves together, and the changes made since `loadedEntries` join it at
 * once; the network back online, the window back in focus and « Réessayer » sync too. It keeps the
 * view of the panel up to date. A 401 checks the session again, once: a session that ended signs
 * the user out, which gives the key of the history back to the history of the device.
 *
 * @returns The engine, already listening; call `requestSync` for the first sync.
 */
export const createSyncEngine = ({
  storage,
  startListening,
  dispatch,
  getState,
  target,
  onStop,
  loadedEntries,
  fetch,
  now = Date.now
}: CreateSyncEngineParams): SyncEngine => {
  // The state of the sync where the storage refuses it, and the last one written otherwise.
  let memoryState: SyncState = readSyncState(storage) ?? { cursor: 0, pendingIds: [] };
  let status: SyncStatus = 'syncing';
  let hasLoaded = memoryState.cursor > 0;
  let running: Promise<void> | null = null;
  let isRequestedAgain = false;
  let hasCheckedSession = false;
  let isStopped = false;

  const readState = () => (storage ? readSyncState(storage) : null) ?? memoryState;

  const publish = () => {
    if (!isStopped) {
      setSyncView({ status, pendingIds: readState().pendingIds, hasLoaded });
    }
  };

  const writeState = (state: SyncState) => {
    memoryState = state;
    writeSyncState({ storage, state });
    publish();
  };

  const queueIds = (ids: readonly string[]) => {
    const state = readState();

    writeState({ ...state, pendingIds: [...addPendingIds({ pendingIds: state.pendingIds, ids })] });
  };

  const writeEntries = (entries: readonly HistoryEntry[]) => {
    writeHistory({ storage, entries });
    dispatch(replaceHistoryEntries([...entries]));
  };

  const isSessionConfirmed = () => getState().account.status === 'signedIn';

  const settle = (outcome: SyncOutcome) => {
    status = STATUS_AFTER[outcome];
    hasLoaded = hasLoaded || outcome === 'synced';

    const checksSession = outcome === 'signedOut' && !hasCheckedSession;

    if (checksSession) {
      hasCheckedSession = true;
      dispatch(sessionCheckStarted());
    }

    publish();
  };

  const runOnce = async () => {
    do {
      isRequestedAgain = false;
      status = 'syncing';
      publish();

      const outcome = await runSync({
        readEntries: () => getState().history.entries,
        readState,
        writeState,
        writeEntries,
        fetch,
        now
      });

      if (isStopped) {
        return;
      }

      settle(outcome);

      if (outcome !== 'synced') {
        return;
      }
    } while (isRequestedAgain);
  };

  const requestSync = () => {
    if (isStopped) {
      return Promise.resolve();
    }

    if (!isSessionConfirmed()) {
      // A check that failed offline leaves the changes queued; one under way leaves the pill as is.
      const hasCheckFailed = getState().account.status === 'signedOut';

      if (hasCheckFailed) {
        status = 'offline';
        publish();
      }

      return Promise.resolve();
    }

    if (running) {
      isRequestedAgain = true;
      return running;
    }

    running = runOnce().finally(() => {
      running = null;
    });

    return running;
  };

  const onOnline = () => {
    if (isSessionConfirmed()) {
      void requestSync();
    } else {
      dispatch(sessionCheckStarted());
    }
  };

  const onOffline = () => {
    status = 'offline';
    publish();
  };

  const onFocus = () => {
    void requestSync();
  };

  const onStorage = (event: StorageEvent) => {
    // A null key tells that another tab cleared the whole storage.
    const concernsSync = event.key === SYNC_STORAGE_KEY || event.key === null;

    if (!concernsSync) {
      return;
    }

    // Another tab signed out, and gave the key of the history back to the device.
    if (storage && readSyncState(storage) === null) {
      stop();
      return;
    }

    publish();
  };

  const removeQueueing = startListening({
    matcher: isUserHistoryChange,
    effect: async (_action, listenerApi) => {
      const ids = findChangedIds({
        before: listenerApi.getOriginalState().history.entries,
        after: listenerApi.getState().history.entries
      });

      if (ids.length === 0) {
        return;
      }

      queueIds(ids);

      // Each change waits for the next: a run of changes leaves together.
      listenerApi.cancelActiveListeners();
      await listenerApi.delay(SYNC_DELAY_MS);
      void requestSync();
    }
  });

  const removeLeaving = startListening({
    matcher: isAnyOf(signedOut, accountDeleted),
    effect: () => {
      leave();
    }
  });

  target.addEventListener('online', onOnline);
  target.addEventListener('offline', onOffline);
  target.addEventListener('focus', onFocus);
  target.addEventListener('storage', onStorage);
  setSyncRetry(() => {
    void requestSync();
  });

  // The calculations made before the check of the session answered: the queueing did not run yet.
  const idsChangedBeforeStart = loadedEntries
    ? findChangedIds({ before: loadedEntries, after: getState().history.entries })
    : [];

  if (idsChangedBeforeStart.length > 0) {
    queueIds(idsChangedBeforeStart);
  } else {
    publish();
  }

  const importEntries = (entries: readonly HistoryEntry[]) => {
    const ids = findChangedIds({ before: getState().history.entries, after: entries });

    writeEntries(entries);
    queueIds(ids);

    return requestSync();
  };

  function stop() {
    if (isStopped) {
      return;
    }

    isStopped = true;
    removeQueueing();
    removeLeaving();
    target.removeEventListener('online', onOnline);
    target.removeEventListener('offline', onOffline);
    target.removeEventListener('focus', onFocus);
    target.removeEventListener('storage', onStorage);
    setSyncRetry(null);
    setSyncView(null);
    onStop();
  }

  function leave() {
    stop();
    leaveAccountHistory(storage);
    dispatch(replaceHistoryEntries(readHistory({ storage, now: now() })));
  }

  return { requestSync, leave, stop, importEntries };
};
