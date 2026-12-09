import type { SyncView } from '../sync/view';
import type { HistoryEntry } from '../types';

/** Parameters of {@link isEntryHidden}. */
interface IsEntryHiddenParams {
  /** Calculations the search finds, those the list shows. */
  foundEntries: readonly HistoryEntry[];
  /** Identifier of the calculation, or `null` for none. */
  id: string | null;
}

/**
 * Tells whether the search hides a calculation, such as the one whose note is being typed.
 *
 * @returns Whether the calculation is missing from those the search finds; `false` for none.
 */
export const isEntryHidden = ({ foundEntries, id }: IsEntryHiddenParams): boolean =>
  id !== null && !foundEntries.some(entry => entry.id === id);

/**
 * A sync that failed: `load` while the history shows nothing yet, « Impossible de charger
 * l'historique. », `sync` once it shows calculations or loaded once, « Synchronisation impossible. »
 * (#322).
 */
export type SyncFailure = 'load' | 'sync';

/** What the history shows of the sync of the account history. */
export interface SyncDisplay {
  /**
   * Whether the history of the account loads for the first time on this device: skeletons in place
   * of the search and the list, and the pill on the line of the title (Loading mockup).
   */
  isLoading: boolean;
  /** Whether the pill shows on its own line, under the title (MainSignedIn mockup). */
  showsPillRow: boolean;
  /** The sync that failed, which a banner says; `null` while it works. */
  failure: SyncFailure | null;
}

/** Parameters of {@link getSyncDisplay}. */
export interface GetSyncDisplayParams {
  /** The view of the sync; `null` for a visitor, whose history shows none of it. */
  view: SyncView | null;
  /** Whether the history holds a calculation. */
  hasHistory: boolean;
}

/** What a history without sync shows of it: nothing. */
const NO_SYNC_DISPLAY: SyncDisplay = { isLoading: false, showsPillRow: false, failure: null };

/**
 * Tells what the history shows of the sync of the account history: skeletons while the history of
 * the account loads for the first time and the device holds none, the banner of a sync that
 * failed, whose text tells whether the history showed anything yet, or the pill under the title.
 *
 * @returns What shows; nothing for a visitor.
 * @example
 * getSyncDisplay({ view: { status: 'syncing', pendingIds: [], hasLoaded: false }, hasHistory: false });
 * // { isLoading: true, showsPillRow: false, failure: null }
 */
export const getSyncDisplay = ({ view, hasHistory }: GetSyncDisplayParams): SyncDisplay => {
  if (view === null) {
    return NO_SYNC_DISPLAY;
  }

  const showsNothingYet = !view.hasLoaded && !hasHistory;

  // The banner of the failure takes the place of the pill.
  if (view.status === 'failed') {
    return { isLoading: false, showsPillRow: false, failure: showsNothingYet ? 'load' : 'sync' };
  }

  const isLoading = view.status === 'syncing' && showsNothingYet;

  return { isLoading, showsPillRow: !isLoading, failure: null };
};
