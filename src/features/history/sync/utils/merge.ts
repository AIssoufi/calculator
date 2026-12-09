import type { HistoryEntry } from '../../types';
import { capEntries, purgeDeletionMarks, sortNewestFirst } from '../../utils/entries';

/** Parameters of {@link mergeServerChanges}. */
export interface MergeServerChangesParams {
  /** The entries of the browser, newest first, deletion marks included. */
  entries: readonly HistoryEntry[];
  /** The changes `GET /api/history` gave, oldest change first. */
  changes: readonly HistoryEntry[];
  /**
   * Whether the changes hold the whole history of the account, as for a first sync or a browser
   * away for more than 30 days: an entry of the browser they leave out was deleted elsewhere,
   * and its mark purged.
   */
  isFullHistory: boolean;
  /** Identifiers of the entries changed on this device and not yet sent: the queue. */
  pendingIds: readonly string[];
  /** Current time, in milliseconds since the epoch, which ages the deletion marks. */
  now: number;
}

/**
 * Applies the changes of the server to the entries of the browser (0018): the version of the
 * server replaces the one of the browser, the last change of an entry winning, except for an
 * entry still in the queue, whose version leaves next and will win on the server, since the
 * server stamps the changes as it receives them. The whole history replaces the entries of the
 * browser but those of the queue. The deletion marks older than 30 days go, then the oldest
 * unpinned entries past 500.
 *
 * @returns The entries, newest first; the same array when the server gave no change to apply.
 * @example
 * mergeServerChanges({ entries, changes: [edited], isFullHistory: false, pendingIds: [], now });
 * // entries, with `edited` in the place of its older version
 */
export const mergeServerChanges = ({
  entries,
  changes,
  isFullHistory,
  pendingIds,
  now
}: MergeServerChangesParams): readonly HistoryEntry[] => {
  const pending = new Set(pendingIds);
  const isPending = (entry: HistoryEntry) => pending.has(entry.id);
  const applied = changes.filter(change => !isPending(change));
  const hasNothingToApply = applied.length === 0 && !isFullHistory;

  if (hasNothingToApply) {
    return entries;
  }

  const kept = isFullHistory ? entries.filter(isPending) : entries;
  const merged = new Map(kept.map(entry => [entry.id, entry]));

  for (const change of applied) {
    merged.set(change.id, change);
  }

  const recent = purgeDeletionMarks({ entries: sortNewestFirst([...merged.values()]), now });

  return capEntries({ entries: recent });
};
