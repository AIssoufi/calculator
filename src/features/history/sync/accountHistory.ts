import { HISTORY_STORAGE_KEY, HISTORY_STORAGE_VERSION } from '../constants';
import type { StoredHistory } from '../types';
import {
  DEVICE_HISTORY_STORAGE_KEY,
  IMPORT_OFFERED_STORAGE_KEY,
  IMPORT_OFFERED_VALUE,
  INITIAL_CURSOR
} from './constants';
import type { SyncStorage } from './types';
import { clearSyncState, readSyncState, writeSyncState } from './utils/storage';

/**
 * The history of the account and the history of the device share the key of the history, one at
 * a time (0018): while an account is signed in, the key holds the account history, kept in sync,
 * and the history of the device waits under its own key, never sent unless the user imports it.
 * The listeners and the other tabs keep reading and writing one key, whichever history it holds.
 */

/** The text of an empty history, which the account history starts from on a new device. */
const EMPTY_HISTORY_TEXT = JSON.stringify({
  version: HISTORY_STORAGE_VERSION,
  entries: []
} satisfies StoredHistory);

/** Parameters of {@link readItem}. */
interface ReadItemParams {
  /** The local storage. */
  storage: SyncStorage;
  /** The key. */
  key: string;
}

/** Reads a key of the storage; `null` when it holds none or refuses the reading. */
const readItem = ({ storage, key }: ReadItemParams) => {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
};

/** Parameters of {@link writeItem}. */
interface WriteItemParams {
  /** The local storage. */
  storage: SyncStorage;
  /** The key. */
  key: string;
  /** The text to keep; `null` takes the key away. */
  text: string | null;
}

/** Writes a key of the storage, or takes it away; a refused storage keeps what it held. */
const writeItem = ({ storage, key, text }: WriteItemParams) => {
  try {
    if (text !== null) {
      storage.setItem(key, text);
    } else if (storage.removeItem) {
      storage.removeItem(key);
    } else {
      storage.setItem(key, '');
    }
  } catch {
    // A full or refused storage: the histories stay as they were.
  }
};

/**
 * Tells whether the key of the history holds the account history, synced on this device: the
 * state of the sync is kept beside it from the first sync on.
 *
 * @param storage - The local storage, or `null` when the browser refuses it.
 * @returns Whether an account history syncs on this device.
 */
export const holdsAccountHistory = (storage: SyncStorage | null): boolean =>
  readSyncState(storage) !== null;

/**
 * Puts the history of the device aside and gives the key of the history to the account history,
 * the first time an account syncs on this device; nothing when the key holds the account history
 * already. The history of the device is never written over: one put aside by a sign-in that did
 * not end stays as it was.
 *
 * @param storage - The local storage, or `null` when the browser refuses it.
 * @returns Whether the account history starts on this device, empty until its first sync.
 */
export const enterAccountHistory = (storage: SyncStorage | null): boolean => {
  if (!storage || holdsAccountHistory(storage)) {
    return false;
  }

  const hasDeviceHistoryAside = readItem({ storage, key: DEVICE_HISTORY_STORAGE_KEY }) !== null;

  if (!hasDeviceHistoryAside) {
    const deviceText = readItem({ storage, key: HISTORY_STORAGE_KEY });

    writeItem({ storage, key: DEVICE_HISTORY_STORAGE_KEY, text: deviceText ?? EMPTY_HISTORY_TEXT });
  }

  writeItem({ storage, key: HISTORY_STORAGE_KEY, text: EMPTY_HISTORY_TEXT });
  writeSyncState({ storage, state: { cursor: INITIAL_CURSOR, pendingIds: [] } });

  return true;
};

/**
 * Gives the key of the history back to the history of the device, as the account leaves this
 * device: a sign-out, a deletion of the account or a session that ended. The account history
 * stays on the server; what its queue held and never left is lost.
 *
 * @param storage - The local storage, or `null` when the browser refuses it.
 */
export const leaveAccountHistory = (storage: SyncStorage | null) => {
  if (!storage) {
    return;
  }

  const deviceText = readItem({ storage, key: DEVICE_HISTORY_STORAGE_KEY });

  writeItem({ storage, key: HISTORY_STORAGE_KEY, text: deviceText ?? EMPTY_HISTORY_TEXT });
  writeItem({ storage, key: DEVICE_HISTORY_STORAGE_KEY, text: null });
  // Last, so that a leave cut short is done again at the next visit.
  clearSyncState(storage);
};

/**
 * Reads the text of the history of the device, put aside while an account is signed in.
 *
 * @param storage - The local storage, or `null` when the browser refuses it.
 * @returns The text; `null` when there is none.
 */
export const readDeviceHistoryText = (storage: SyncStorage | null): string | null =>
  storage ? readItem({ storage, key: DEVICE_HISTORY_STORAGE_KEY }) : null;

/**
 * Tells whether the import of the history of the device was offered on this device already: it
 * is offered once, at the first sign-in.
 *
 * @param storage - The local storage, or `null` when the browser refuses it.
 * @returns Whether it was offered; `false` without a storage.
 */
export const wasImportOffered = (storage: SyncStorage | null): boolean =>
  storage ? readItem({ storage, key: IMPORT_OFFERED_STORAGE_KEY }) === IMPORT_OFFERED_VALUE : false;

/**
 * Notes that the import was offered on this device, whatever the user chose.
 *
 * @param storage - The local storage, or `null` when the browser refuses it.
 */
export const writeImportOffered = (storage: SyncStorage | null) => {
  if (storage) {
    writeItem({ storage, key: IMPORT_OFFERED_STORAGE_KEY, text: IMPORT_OFFERED_VALUE });
  }
};
