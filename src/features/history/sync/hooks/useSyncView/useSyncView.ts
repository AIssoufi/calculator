import { useSyncExternalStore } from 'react';

import { getSyncView, type SyncView, subscribeSyncView } from '../../view';

/**
 * Reads the view of the sync of the account history, and renders again when it changes.
 *
 * @returns The view; `null` for a visitor, or while the account history does not sync.
 * @example const sync = useSyncView(); // { status: 'synced', pendingIds: [], hasLoaded: true }
 */
export const useSyncView = (): SyncView | null =>
  useSyncExternalStore(subscribeSyncView, getSyncView);
