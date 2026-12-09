import { isRecord } from '../../utils/parse';
import { SYNC_STORAGE_KEY } from '../../constants';
import { INITIAL_CURSOR, SYNC_STORAGE_VERSION } from '../constants';
import type { SyncState, SyncStorage } from '../types';

/** Parameters of {@link writeSyncState}. */
export interface WriteSyncStateParams {
  /** The local storage, or `null` when the browser refuses it. */
  storage: SyncStorage | null;
  /** The state to keep. */
  state: SyncState;
}

/** The state of a browser that never synced, or whose state does not read: it starts again. */
const createInitialState = (): SyncState => ({ cursor: INITIAL_CURSOR, pendingIds: [] });

/** Tells whether a value is a stamp of the server: a whole number of milliseconds, 0 or more. */
const isCursor = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) >= 0;

/** Parses a text of JSON; `undefined` for a text that is no JSON. */
const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/** Tells whether a value is an identifier of an entry. */
const isEntryId = (value: unknown): value is string => typeof value === 'string' && value !== '';

/** Reads the queue: each identifier once, in its order. */
const readPendingIds = (value: unknown): string[] => {
  const ids = Array.isArray(value) ? value.filter(isEntryId) : [];

  return [...new Set(ids)];
};

/**
 * Parses the text of the storage into a state of the sync. A text that does not read, or of
 * another version, gives the state of a first sync: the browser then asks for the whole history,
 * which loses nothing but the queue.
 *
 * @param text - The text the storage holds under the key of the sync.
 * @returns The state; `null` when the storage holds none, or an empty text, as on a device where
 * the account history never synced, or after it left.
 * @example
 * parseSyncState('{"version":1,"cursor":12,"pendingIds":["a"]}');
 * // { cursor: 12, pendingIds: ['a'] }
 */
export const parseSyncState = (text: string | null): SyncState | null => {
  const isMissing = text === null || text === '';

  if (isMissing) {
    return null;
  }

  const stored = parseJson(text);
  const isKnownFormat = isRecord(stored) && stored.version === SYNC_STORAGE_VERSION;

  if (!isKnownFormat) {
    return createInitialState();
  }

  return {
    cursor: isCursor(stored.cursor) ? stored.cursor : INITIAL_CURSOR,
    pendingIds: readPendingIds(stored.pendingIds)
  };
};

/**
 * Reads the state of the sync from the local storage.
 *
 * @param storage - The local storage, or `null` when the browser refuses it.
 * @returns The state; `null` when the storage holds none, is missing or refuses the reading.
 */
export const readSyncState = (storage: SyncStorage | null): SyncState | null => {
  try {
    return parseSyncState(storage?.getItem(SYNC_STORAGE_KEY) ?? null);
  } catch {
    return null;
  }
};

/**
 * Writes the state of the sync to the local storage. A storage that is full or refused keeps what
 * it held: the sync goes on in memory.
 *
 * @returns Whether the storage kept it.
 */
export const writeSyncState = ({ storage, state }: WriteSyncStateParams): boolean => {
  if (!storage) {
    return false;
  }

  const text = JSON.stringify({ version: SYNC_STORAGE_VERSION, ...state });

  try {
    storage.setItem(SYNC_STORAGE_KEY, text);
    return true;
  } catch {
    return false;
  }
};

/**
 * Takes the state of the sync away, as the account leaves this device.
 *
 * @param storage - The local storage, or `null` when the browser refuses it.
 */
export const clearSyncState = (storage: SyncStorage | null) => {
  try {
    if (storage?.removeItem) {
      storage.removeItem(SYNC_STORAGE_KEY);
    } else {
      storage?.setItem(SYNC_STORAGE_KEY, '');
    }
  } catch {
    // A refused storage keeps nothing to take away.
  }
};
