/**
 * What the history panel shows of the sync of the account history (I12, Loading mockup): a small
 * store outside Redux, as the shared session keeps its own, so that the main script carries none
 * of it. The engine of the sync, loaded once the user signed in, writes it; the panel reads it
 * with `useSyncView`. A visitor never has one.
 */

/** Where the sync stands, which the pill of the panel says. */
export type SyncStatus = 'syncing' | 'synced' | 'offline' | 'failed';

/** What the panel shows of the sync. */
export interface SyncView {
  /** Where the sync stands. */
  status: SyncStatus;
  /** Identifiers of the entries not yet received by the server, whose rows are dimmed. */
  pendingIds: readonly string[];
  /**
   * Whether this device received the history of the account once: until then, the panel shows
   * skeletons rather than an empty list.
   */
  hasLoaded: boolean;
}

/** A function called each time the view changes. */
type ViewListener = () => void;

/** The view and who follows it. */
const viewStore: {
  /** The view; `null` while no account history syncs on this device. */
  view: SyncView | null;
  /** Called on each change. */
  listeners: Set<ViewListener>;
  /** Syncs again, from « Réessayer »; `null` while no engine runs. */
  retry: (() => void) | null;
} = { view: null, listeners: new Set(), retry: null };

/**
 * Gives the view of the sync.
 *
 * @returns The view; `null` while no account history syncs on this device.
 */
export const getSyncView = (): SyncView | null => viewStore.view;

/**
 * Follows the changes of the view, as `useSyncExternalStore` asks.
 *
 * @param listener - Called on each change.
 * @returns A function that stops following.
 */
export const subscribeSyncView = (listener: ViewListener) => {
  viewStore.listeners.add(listener);

  return () => {
    viewStore.listeners.delete(listener);
  };
};

/**
 * Sets the view, and tells those who follow it when it changed.
 *
 * @param view - The new view; `null` once the account history no longer syncs.
 */
export const setSyncView = (view: SyncView | null) => {
  if (view === viewStore.view) {
    return;
  }

  viewStore.view = view;
  viewStore.listeners.forEach(listener => listener());
};

/**
 * Sets what « Réessayer » does: the engine of the sync gives it as it starts, and takes it away
 * as it stops.
 *
 * @param retry - Syncs again; `null` while no engine runs.
 */
export const setSyncRetry = (retry: (() => void) | null) => {
  viewStore.retry = retry;
};

/** Syncs again, from « Réessayer » of the banner; nothing while no engine runs. */
export const retrySync = () => {
  viewStore.retry?.();
};
