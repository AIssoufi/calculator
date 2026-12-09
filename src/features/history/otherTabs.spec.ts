import { sessionCheckStarted } from '../account/accountSlice';
import { HISTORY_STORAGE_KEY, HISTORY_STORAGE_VERSION, SYNC_STORAGE_KEY } from './constants';
import { replaceHistoryEntries } from './historySlice';
import { followOtherTabs } from './otherTabs';
import { createMemoryStorage, createTestEntries } from './testUtils';

// The state of the sync of an account history, as a tab that syncs writes it.
const SYNC_TEXT = '{"version":1,"cursor":0,"pendingIds":[]}';

/** Fires the `storage` event that another tab causes by writing a key, or clearing all. */
const fireStorageEvent = (key: string | null) => {
  window.dispatchEvent(new StorageEvent('storage', { key }));
};

/** Fires the `pageshow` event of a tab shown again, from the cache of the browser or not. */
const firePageShow = (persisted: boolean) => {
  window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted }));
};

describe('followOtherTabs', () => {
  const entries = createTestEntries(2);
  const storage = createMemoryStorage({
    [HISTORY_STORAGE_KEY]: JSON.stringify({ version: HISTORY_STORAGE_VERSION, entries })
  });
  let stopFollowing = () => undefined as void;

  afterEach(() => {
    stopFollowing();
  });

  it('takes the history another tab wrote', () => {
    const dispatch = vi.fn();
    stopFollowing = followOtherTabs({ target: window, storage, dispatch });

    fireStorageEvent(HISTORY_STORAGE_KEY);

    expect(dispatch).toHaveBeenCalledExactlyOnceWith(replaceHistoryEntries(entries));
  });

  it('reads the storage again when another tab clears it all', () => {
    const dispatch = vi.fn();
    stopFollowing = followOtherTabs({ target: window, storage: createMemoryStorage(), dispatch });

    fireStorageEvent(null);

    expect(dispatch).toHaveBeenCalledExactlyOnceWith(replaceHistoryEntries([]));
  });

  it('checks the session when another tab starts the sync of the account history', () => {
    const dispatch = vi.fn();
    stopFollowing = followOtherTabs({ target: window, storage, dispatch });

    window.dispatchEvent(
      new StorageEvent('storage', { key: SYNC_STORAGE_KEY, oldValue: null, newValue: SYNC_TEXT })
    );

    expect(dispatch).toHaveBeenCalledExactlyOnceWith(sessionCheckStarted());
  });

  it('checks nothing when the sync ran already, stops elsewhere, or for another key', () => {
    const dispatch = vi.fn();
    stopFollowing = followOtherTabs({ target: window, storage, dispatch });

    const events: StorageEventInit[] = [
      { key: SYNC_STORAGE_KEY, oldValue: SYNC_TEXT, newValue: SYNC_TEXT },
      { key: SYNC_STORAGE_KEY, oldValue: SYNC_TEXT, newValue: null },
      { key: 'another-key', oldValue: null, newValue: SYNC_TEXT }
    ];

    events.forEach(init => window.dispatchEvent(new StorageEvent('storage', init)));

    expect(dispatch).not.toHaveBeenCalled();
  });

  it('ignores the other keys of the storage', () => {
    const dispatch = vi.fn();
    stopFollowing = followOtherTabs({ target: window, storage, dispatch });

    fireStorageEvent('another-key');

    expect(dispatch).not.toHaveBeenCalled();
  });

  it('reads the history again when the tab comes back from the cache of the browser', () => {
    const dispatch = vi.fn();
    stopFollowing = followOtherTabs({ target: window, storage, dispatch });

    firePageShow(true);

    expect(dispatch).toHaveBeenCalledExactlyOnceWith(replaceHistoryEntries(entries));
  });

  it('does not read the history again when the page is shown for the first time', () => {
    const dispatch = vi.fn();
    stopFollowing = followOtherTabs({ target: window, storage, dispatch });

    firePageShow(false);

    expect(dispatch).not.toHaveBeenCalled();
  });

  it('stops following once asked', () => {
    const dispatch = vi.fn();
    followOtherTabs({ target: window, storage, dispatch })();

    fireStorageEvent(HISTORY_STORAGE_KEY);
    firePageShow(true);

    expect(dispatch).not.toHaveBeenCalled();
  });
});
