import type { HistoryChangesResponse, HistoryStorage } from '../types';

/**
 * The state of the sync of the account history on this device (0018), kept in the local storage
 * beside the entries: where the browser stands, and what it still has to send.
 */
export interface SyncState {
  /** Stamp of the last change received, to send as `since`; `0` asks for the whole history. */
  cursor: number;
  /**
   * Identifiers of the entries changed on this device and not yet received by the server, oldest
   * change first: the queue, which leaves when the network returns.
   */
  pendingIds: string[];
}

/** The local storage of the state of the sync, which may also take a key away. */
export type SyncStorage = HistoryStorage & Partial<Pick<Storage, 'removeItem'>>;

/**
 * Why a request of the sync failed: the network is down (`offline`), the session ended
 * (`signedOut`, a 401), or the Worker refused or answered something unreadable (`failed`).
 */
export type SyncFailure = 'offline' | 'signedOut' | 'failed';

/** A request of the sync that failed. */
export interface FailedSyncResult {
  /** Always `false`. */
  isOk: false;
  /** Why it failed. */
  failure: SyncFailure;
}

/** The changes `GET /api/history` gave, or why it failed. */
export type ChangesResult =
  | {
      /** Always `true`. */
      isOk: true;
      /** The changes, the cursor and whether they hold the whole history. */
      changes: HistoryChangesResponse;
    }
  | FailedSyncResult;

/** What `POST /api/history` answered, or why it failed. */
export type WriteResult =
  | {
      /** Always `true`. */
      isOk: true;
      /** How many changes the server kept. */
      written: number;
    }
  | FailedSyncResult;
