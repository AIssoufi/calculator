import { MAX_CHANGES_PER_REQUEST } from '../../constants';
import type { HistoryEntry } from '../../types';

/** Parameters of {@link findChangedIds}. */
export interface FindChangedIdsParams {
  /** The entries before an action of the user. */
  before: readonly HistoryEntry[];
  /** The entries after it. */
  after: readonly HistoryEntry[];
}

/** Parameters of {@link addPendingIds}. */
export interface AddPendingIdsParams {
  /** The queue, oldest change first. */
  pendingIds: readonly string[];
  /** Identifiers of the entries just changed. */
  ids: readonly string[];
}

/** Parameters of {@link takeChanges}. */
export interface TakeChangesParams {
  /** The entries of the browser, deletion marks included. */
  entries: readonly HistoryEntry[];
  /** The queue, oldest change first. */
  pendingIds: readonly string[];
  /** Most changes to take. @default MAX_CHANGES_PER_REQUEST, 100 */
  max?: number;
}

/** Parameters of {@link removeSentIds}. */
export interface RemoveSentIdsParams {
  /** The queue as it stands now, which may have grown while the changes were on their way. */
  pendingIds: readonly string[];
  /** The changes the server received, as they were sent. */
  sent: readonly HistoryEntry[];
  /** The entries of the browser as they stand now. */
  entries: readonly HistoryEntry[];
}

/** Parameters of {@link hasSameVersion}. */
interface HasSameVersionParams {
  /** An entry. */
  entry: HistoryEntry;
  /** Another version of the same entry. */
  other: HistoryEntry;
}

/** Indexes entries by their identifier. */
const indexById = (entries: readonly HistoryEntry[]) =>
  new Map(entries.map(entry => [entry.id, entry]));

/**
 * Tells whether two versions of an entry hold the same changes: the fields the user changes, and
 * the update date each change sets.
 */
const hasSameVersion = ({ entry, other }: HasSameVersionParams) =>
  entry.updatedAt === other.updatedAt &&
  entry.deletedAt === other.deletedAt &&
  entry.note === other.note &&
  entry.pinned === other.pinned;

/**
 * Finds the entries an action of the user added or changed: a calculation, a note, a pin, a
 * deletion, « Tout effacer » or « Annuler ». An entry the cap of 500 dropped is no change: the
 * server keeps it. Neither is an entry read again from the storage, a new object with the same
 * version: the history of the tab does so after a pull wrote the storage, and the whole history
 * would leave again.
 *
 * @returns The identifiers, in the order of the entries after the action.
 * @example
 * findChangedIds({ before: [a], after: [{ ...a, note: 'TVA' }] }); // [a.id]
 * findChangedIds({ before: [a], after: [{ ...a }] }); // []
 */
export const findChangedIds = ({ before, after }: FindChangedIdsParams): string[] => {
  const previous = indexById(before);
  const isChanged = (entry: HistoryEntry) => {
    const other = previous.get(entry.id);

    return other === undefined || !hasSameVersion({ entry, other });
  };

  return after.filter(isChanged).map(entry => entry.id);
};

/**
 * Adds the entries just changed to the queue. An entry already in it keeps its place: its latest
 * version is what leaves, whenever it leaves.
 *
 * @returns The queue; the same array when every identifier was in it already.
 * @example
 * addPendingIds({ pendingIds: ['a'], ids: ['b', 'a', 'b'] }); // ['a', 'b']
 */
export const addPendingIds = ({ pendingIds, ids }: AddPendingIdsParams): readonly string[] => {
  const queued = new Set(pendingIds);
  const added = [...new Set(ids)].filter(id => !queued.has(id));

  return added.length === 0 ? pendingIds : [...pendingIds, ...added];
};

/**
 * Takes the next changes to send from the queue: the latest version of each entry, deletion marks
 * included, oldest change first, at most `max`. An identifier whose entry is gone, which the cap
 * of 500 dropped before it could leave, gives nothing.
 *
 * @returns The changes, whole entries as the browser keeps them.
 */
export const takeChanges = ({
  entries,
  pendingIds,
  max = MAX_CHANGES_PER_REQUEST
}: TakeChangesParams): HistoryEntry[] => {
  const byId = indexById(entries);
  const changes = pendingIds.flatMap(id => byId.get(id) ?? []);

  return changes.slice(0, Math.max(max, 0));
};

/**
 * Takes the changes the server received out of the queue. An entry changed again while they were
 * on their way stays, so that its new version leaves too; an entry that is gone leaves the queue,
 * since nothing is left to send.
 *
 * @returns The queue left, in its order.
 */
export const removeSentIds = ({ pendingIds, sent, entries }: RemoveSentIdsParams): string[] => {
  const sentById = indexById(sent);
  const byId = indexById(entries);

  return pendingIds.filter(id => {
    const entry = byId.get(id);
    const sentEntry = sentById.get(id);

    if (entry === undefined) {
      return false;
    }

    const isReceived = sentEntry !== undefined && hasSameVersion({ entry, other: sentEntry });

    return !isReceived;
  });
};
