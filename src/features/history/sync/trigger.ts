import { isAnyOf } from '@reduxjs/toolkit';

import { sessionCheckFailed, sessionChecked } from '../../account/accountSlice';
import { SYNC_STORAGE_KEY } from '../constants';
import type { SyncStartListening } from './engine';
import type { SyncStorage } from './types';

/**
 * The entry of the sync of the account history, which the trigger loads on demand with the client
 * of the Worker for the account, in its chunk.
 */
export type SyncStartModule = Pick<typeof import('./start'), 'startHistorySync'>;

/** Parameters of {@link addHistorySyncTrigger}. */
export interface AddHistorySyncTriggerParams {
  /** `startListening` of the listener middleware of the store. */
  startListening: SyncStartListening;
  /** The local storage, or `null` when the browser refuses it. */
  storage: SyncStorage | null;
  /** Loads the entry of the sync. @default `import('../../account/api')` */
  load?: () => Promise<SyncStartModule>;
}

/** Loads the entry of the sync with the client of the Worker for the account, in its chunk. */
const loadSyncStart = () => import('../../account/api');

/**
 * Tells whether the key of the history holds an account history, from the state of its sync,
 * without loading the code of the sync.
 */
const holdsSyncState = (storage: SyncStorage) => {
  try {
    return Boolean(storage.getItem(SYNC_STORAGE_KEY));
  } catch {
    return false;
  }
};

/**
 * Starts the sync of the account history once the Worker answered the check of the session, the
 * only part of it in the main script (R12): a signed-in user loads it and syncs; a session that
 * ended, or a check that failed offline, loads it only when this device holds an account history,
 * to give the key back to the history of the device, or to keep queueing the changes until the
 * network returns. A chunk that fails to load leaves the history as it is until the next visit.
 * A browser that refuses the local storage, as the tests do, never syncs: the account history
 * needs it to put the history of the device aside.
 *
 * @returns A function that removes the trigger.
 */
export const addHistorySyncTrigger = ({
  startListening,
  storage,
  load = loadSyncStart
}: AddHistorySyncTriggerParams) =>
  startListening({
    matcher: isAnyOf(sessionChecked, sessionCheckFailed),
    effect: async (action, listenerApi) => {
      if (!storage) {
        return;
      }

      const user = sessionChecked.match(action) ? action.payload : undefined;
      const isNeeded = Boolean(user) || holdsSyncState(storage);

      if (!isNeeded) {
        return;
      }

      try {
        const { startHistorySync } = await load();

        startHistorySync({
          user,
          storage,
          startListening,
          dispatch: listenerApi.dispatch,
          getState: listenerApi.getState
        });
      } catch {
        // The chunk failed to load, offline or after a deploy: the sync starts at the next visit.
      }
    }
  });
