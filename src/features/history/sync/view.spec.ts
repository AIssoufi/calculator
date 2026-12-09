import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  getSyncView,
  retrySync,
  setSyncRetry,
  setSyncView,
  subscribeSyncView,
  type SyncView
} from './view';

/** A view of a history synced. */
const SYNCED: SyncView = { status: 'synced', pendingIds: [], hasLoaded: true };

afterEach(() => {
  setSyncView(null);
  setSyncRetry(null);
});

describe('the view of the sync', () => {
  it('starts with no view, as for a visitor', () => {
    expect(getSyncView()).toBeNull();
  });

  it('gives the view set, and tells each follower once per change', () => {
    const first = vi.fn();
    const second = vi.fn();

    subscribeSyncView(first);
    subscribeSyncView(second);
    setSyncView(SYNCED);

    expect(getSyncView()).toBe(SYNCED);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });

  it('tells nobody when the same view is set again', () => {
    const listener = vi.fn();

    setSyncView(SYNCED);
    subscribeSyncView(listener);
    setSyncView(SYNCED);

    expect(listener).not.toHaveBeenCalled();
  });

  it('stops telling a follower that unsubscribed', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeSyncView(listener);

    unsubscribe();
    setSyncView(SYNCED);
    setSyncView(null);

    expect(listener).not.toHaveBeenCalled();
    expect(getSyncView()).toBeNull();
  });
});

describe('retrySync', () => {
  it('syncs again through the engine that runs', () => {
    const retry = vi.fn();

    setSyncRetry(retry);
    retrySync();

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it('does nothing while no engine runs', () => {
    const retry = vi.fn();

    setSyncRetry(retry);
    setSyncRetry(null);

    expect(() => retrySync()).not.toThrow();
    expect(retry).not.toHaveBeenCalled();
  });
});
