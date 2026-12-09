import type { AccountUser } from '../../account/types';
import { replaceHistoryEntries } from '../historySlice';
import type { HistoryEntry } from '../types';
import { capEntries, isShownEntry, sortNewestFirst } from '../utils/entries';
import { parseHistory, readHistory } from '../utils/storage';
import { historyImportOpened } from '../viewSlice';
import {
  enterAccountHistory,
  holdsAccountHistory,
  leaveAccountHistory,
  readDeviceHistoryText,
  wasImportOffered,
  writeImportOffered
} from './accountHistory';
import { createSyncEngine, type CreateSyncEngineParams, type SyncEngine } from './engine';
import { getSyncView } from './view';

/**
 * The entry of the sync of the account history, which the store loads with `import()` once the
 * Worker answered the check of the session: a visitor who never signed in loads none of it.
 */

/** Parameters of {@link startHistorySync}. */
export interface StartHistorySyncParams extends Omit<CreateSyncEngineParams, 'onStop' | 'target'> {
  /**
   * The user the check of the session gave; `null` when the session ended; `undefined` when the
   * check failed, offline, which keeps the account history of this device and its queue.
   */
  user: AccountUser | null | undefined;
  /** The window. @default `window` */
  target?: CreateSyncEngineParams['target'];
}

/** How many calculations and notes an import adds, or offers to add, to the account. */
export interface ImportCounts {
  /** Calculations. */
  entryCount: number;
  /** Calculations with a note. */
  noteCount: number;
}

/** What the import added, and whether it waits to reach the account. */
export interface ImportResult extends ImportCounts {
  /** Whether a calculation it added has not reached the server yet, offline or after an error. */
  isPending: boolean;
}

/** What the import offers: the calculations of the device, newest first, and their counts. */
export interface ImportOffer extends ImportCounts {
  /** The calculations of the device, newest first. */
  entries: HistoryEntry[];
}

/** The engine that runs, and what the import needs from the store. */
const sync: {
  /** The engine; `null` while no account history syncs. */
  engine: SyncEngine | null;
  /** The parameters it started with; `null` before the first start. */
  params: StartHistorySyncParams | null;
} = { engine: null, params: null };

/** Reads the calculations of the device, put aside while the account is signed in. */
const readDeviceEntries = ({ storage, now = Date.now }: StartHistorySyncParams) =>
  parseHistory({ text: readDeviceHistoryText(storage), now: now() }).filter(isShownEntry);

/**
 * Counts the calculations and the notes of a list of entries.
 *
 * @param entries - Shown entries.
 * @returns The counts.
 * @example countImport([withNote, withoutNote]); // { entryCount: 2, noteCount: 1 }
 */
export const countImport = (entries: readonly HistoryEntry[]): ImportCounts => ({
  entryCount: entries.length,
  noteCount: entries.filter(entry => entry.note !== '').length
});

/**
 * Starts the sync of the account history, or syncs again when it runs; with no user, stops it and
 * gives the key of the history back to the history of the device. The first sign-in of a device
 * puts its history aside, and opens the import when it holds calculations and the import was
 * never offered on this device.
 *
 * @param params - The user, the storage, the store and the window the sync runs with.
 */
export const startHistorySync = (params: StartHistorySyncParams) => {
  const { user, storage, dispatch, target = window } = params;

  if (user === null) {
    if (sync.engine) {
      sync.engine.leave();
    } else if (holdsAccountHistory(storage)) {
      leaveAccountHistory(storage);
      dispatch(replaceHistoryEntries(readHistory({ storage, now: Date.now() })));
    }

    return;
  }

  if (!sync.engine) {
    // At the first sign-in of a device, the history of the store empties: the changes made before
    // the start stay in the history of the device, which the import offers.
    if (enterAccountHistory(storage)) {
      dispatch(replaceHistoryEntries([]));
    }

    sync.params = params;
    sync.engine = createSyncEngine({
      ...params,
      target,
      onStop: () => {
        sync.engine = null;
      }
    });

    const offersImport = !wasImportOffered(storage) && readDeviceEntries(params).length > 0;

    if (offersImport) {
      dispatch(historyImportOpened());
    }
  }

  void sync.engine.requestSync();
};

/**
 * Gives what the import offers: the calculations of the device, put aside at the sign-in.
 *
 * @returns The offer; no calculation while no account history syncs, nor once the import was
 * answered: another tab of the browser may answer it while the dialog of this one loads (#324).
 */
export const readImportOffer = (): ImportOffer => {
  const { params } = sync;
  const isStillOffered = params !== null && !wasImportOffered(params.storage);
  const entries = isStillOffered ? readDeviceEntries(params) : [];

  return { entries, ...countImport(entries) };
};

/**
 * Adds the calculations of the device to the account history (« Ajouter à mon compte »): they
 * join its entries and the queue, then sync. A calculation the account holds already is left
 * out. The device keeps its own copy, which comes back at the sign-out.
 *
 * @returns The counts of what was added, once the sync ended, whatever its outcome, and whether
 * some of it waits in the queue, offline or after an error.
 */
export const importDeviceHistory = async (): Promise<ImportResult> => {
  const { engine, params } = sync;

  if (!engine || !params) {
    return { entryCount: 0, noteCount: 0, isPending: false };
  }

  writeImportOffered(params.storage);

  const current = params.getState().history.entries;
  const knownIds = new Set(current.map(entry => entry.id));
  const added = readDeviceEntries(params).filter(entry => !knownIds.has(entry.id));

  const entries = capEntries({ entries: sortNewestFirst([...current, ...added]) });
  const keptIds = new Set(entries.map(entry => entry.id));

  await engine.importEntries(entries);

  // A calculation older than the 500 newest of the account stays on the device alone.
  const imported = added.filter(entry => keptIds.has(entry.id));
  const pendingIds = new Set(getSyncView()?.pendingIds);

  return {
    ...countImport(imported),
    isPending: imported.some(entry => pendingIds.has(entry.id))
  };
};

/** Notes that the import was offered, as « Ne pas importer » leaves the calculations on the device. */
export const declineImport = () => {
  writeImportOffered(sync.params?.storage ?? null);
};
