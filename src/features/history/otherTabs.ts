import type { Dispatch, UnknownAction } from '@reduxjs/toolkit';

import { sessionCheckStarted } from '../account/accountSlice';
import { HISTORY_STORAGE_KEY, SYNC_STORAGE_KEY } from './constants';
import { replaceHistoryEntries } from './historySlice';
import type { HistoryStorage } from './types';
import { readHistory } from './utils/storage';

/** Parameters of {@link followOtherTabs}. */
interface FollowOtherTabsParams {
  /**
   * Window whose `storage` events tell that another tab wrote to the storage, and whose `pageshow`
   * events that the tab comes back from the cache of the browser.
   */
  target: Pick<Window, 'addEventListener' | 'removeEventListener'>;
  /** Storage of the history, which the other tabs share. */
  storage: HistoryStorage;
  /** `dispatch` of the store of this tab. */
  dispatch: Dispatch<UnknownAction>;
}

/**
 * Reads the history again each time another tab of the site writes it or clears the storage, and
 * when the tab comes back from the cache of the browser, by its back button, where it heard none
 * of these writes: the tab then shows the calculations of the others too. When another tab signs
 * in and starts the sync of the account history, this tab checks the session, whose answer starts
 * its own sync (#324); a sign-out in another tab stops it (see the engine of the sync).
 *
 * @returns A function that stops following the other tabs.
 */
export const followOtherTabs = ({ target, storage, dispatch }: FollowOtherTabsParams) => {
  const readAgain = () => {
    dispatch(replaceHistoryEntries(readHistory({ storage, now: Date.now() })));
  };
  const followWrite = (event: StorageEvent) => {
    // A null key tells that another tab cleared the whole storage.
    const concernsHistory = event.key === HISTORY_STORAGE_KEY || event.key === null;
    const startsSyncElsewhere =
      event.key === SYNC_STORAGE_KEY && event.oldValue === null && event.newValue !== null;

    if (concernsHistory) {
      readAgain();
    }

    if (startsSyncElsewhere) {
      dispatch(sessionCheckStarted());
    }
  };
  const readAgainOnReturn = (event: PageTransitionEvent) => {
    if (event.persisted) {
      readAgain();
    }
  };

  target.addEventListener('storage', followWrite);
  target.addEventListener('pageshow', readAgainOnReturn);

  return () => {
    target.removeEventListener('storage', followWrite);
    target.removeEventListener('pageshow', readAgainOnReturn);
  };
};
