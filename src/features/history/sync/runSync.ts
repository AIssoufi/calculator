import type { HistoryEntry } from '../types';
import { type Fetch, requestHistoryChanges, sendHistoryChanges } from './api';
import type { SyncFailure, SyncState } from './types';
import { mergeServerChanges } from './utils/merge';
import { removeSentIds, takeChanges } from './utils/queue';

/** How a sync ended: the history is up to date, or why it is not. */
export type SyncOutcome = 'synced' | SyncFailure;

/** Parameters of {@link runSync}. */
export interface RunSyncParams {
  /**
   * Reads the entries as they stand now: the user may change them while a request is on its way.
   */
  readEntries: () => readonly HistoryEntry[];
  /** Reads the state of the sync as it stands now. */
  readState: () => SyncState;
  /** Keeps a new state of the sync. */
  writeState: (state: SyncState) => void;
  /** Applies the entries merged with the changes of the server; never called when none applies. */
  writeEntries: (entries: readonly HistoryEntry[]) => void;
  /** The `fetch` to call. @default the `fetch` of the window */
  fetch?: Fetch;
  /** Gives the current time, which ages the deletion marks. @default `Date.now` */
  now?: () => number;
}

/** Parameters of {@link sendQueue}. */
type SendQueueParams = Pick<RunSyncParams, 'readEntries' | 'readState' | 'writeState' | 'fetch'>;

/**
 * Sends the queue in parts of 100, the oldest changes first, and takes each part the server
 * received out of it. It stops when a part leaves the queue no shorter, as when the user keeps
 * changing entries while they leave: the next sync sends the rest.
 *
 * @returns `null` once the queue is sent, or why a request failed.
 */
const sendQueue = async ({
  readEntries,
  readState,
  writeState,
  fetch
}: SendQueueParams): Promise<SyncFailure | null> => {
  const start = readState();
  // An entry the cap of 500 dropped before it could leave has nothing to send.
  let pendingIds = removeSentIds({
    pendingIds: start.pendingIds,
    sent: [],
    entries: readEntries()
  });

  if (pendingIds.length !== start.pendingIds.length) {
    writeState({ ...start, pendingIds });
  }

  for (;;) {
    const changes = takeChanges({ entries: readEntries(), pendingIds });

    if (changes.length === 0) {
      return null;
    }

    const result = await sendHistoryChanges({ changes, fetch });

    if (!result.isOk) {
      return result.failure;
    }

    const current = readState();
    const left = removeSentIds({
      pendingIds: current.pendingIds,
      sent: changes,
      entries: readEntries()
    });
    const hasProgressed = left.length < pendingIds.length;

    writeState({ ...current, pendingIds: left });
    pendingIds = left;

    if (!hasProgressed) {
      return null;
    }
  }
};

/**
 * Syncs the account history once (0018): sends the queue, then asks for the changes made since
 * the last sync, this device's own included, and merges them with the entries. The server stamps
 * each change as it receives it, so the changes sent first come back with their stamp.
 *
 * @returns `synced`, or why it stopped: `offline`, `signedOut` or `failed`. What was sent before
 * a failure stays sent, and the rest waits in the queue.
 * @example
 * await runSync({ readEntries, readState, writeState, writeEntries }); // 'synced'
 */
export const runSync = async ({
  readEntries,
  readState,
  writeState,
  writeEntries,
  fetch,
  now = Date.now
}: RunSyncParams): Promise<SyncOutcome> => {
  const sendFailure = await sendQueue({ readEntries, readState, writeState, fetch });

  if (sendFailure !== null) {
    return sendFailure;
  }

  const result = await requestHistoryChanges({ since: readState().cursor, fetch });

  if (!result.isOk) {
    return result.failure;
  }

  const { entries: changes, cursor, isFullHistory } = result.changes;
  const current = readState();
  const entries = readEntries();
  const merged = mergeServerChanges({
    entries,
    changes,
    isFullHistory,
    pendingIds: current.pendingIds,
    now: now()
  });

  if (merged !== entries) {
    writeEntries(merged);
  }

  writeState({ ...current, cursor });

  return 'synced';
};
