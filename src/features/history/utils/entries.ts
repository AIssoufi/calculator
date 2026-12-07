import { DELETION_MARK_LIFETIME_MS, MAX_HISTORY_ENTRIES, MAX_NOTE_LENGTH } from '../constants';
import type { HistoryEntry } from '../types';

/** Parameters of {@link capEntries}. */
interface CapEntriesParams {
  /** Entries, newest first, deletion marks included. */
  entries: readonly HistoryEntry[];
  /** Most entries shown to keep. @default MAX_HISTORY_ENTRIES */
  max?: number;
}

/** Parameters of {@link purgeDeletionMarks}. */
interface PurgeDeletionMarksParams {
  /** Entries, deletion marks included. */
  entries: readonly HistoryEntry[];
  /** Current time, in milliseconds since the epoch. */
  now: number;
}

/** Parameters of {@link createDeletionMark}. */
interface CreateDeletionMarkParams {
  /** Identifier of the deleted entry. */
  id: string;
  /** When the deleted calculation was made, in milliseconds since the epoch. */
  createdAt: number;
  /** When the entry was deleted, in milliseconds since the epoch, its update date too. */
  deletedAt: number;
}

/**
 * Makes the deletion mark of an entry: its identifier and its dates only. The calculation and the
 * note leave the storage at once, « Annuler » putting back the copy kept in memory, while the
 * mark tells the sync of T11b which entry to delete (0018).
 *
 * @returns The mark, with no expression, result, note nor pin.
 * @example createDeletionMark({ id, createdAt, deletedAt: Date.now() })
 */
export const createDeletionMark = ({
  id,
  createdAt,
  deletedAt
}: CreateDeletionMarkParams): HistoryEntry => ({
  id,
  expression: [],
  result: '',
  note: '',
  pinned: false,
  createdAt,
  updatedAt: deletedAt,
  deletedAt
});

/**
 * Tells whether an entry is shown: it has no deletion mark.
 *
 * @param entry - Entry of the history.
 * @returns `false` for a deleted entry.
 */
export const isShownEntry = (entry: HistoryEntry): boolean => entry.deletedAt === null;

/**
 * Sorts entries from the newest to the oldest calculation; entries made at the same millisecond
 * keep their order.
 *
 * @param entries - Entries in any order.
 * @returns A new array, newest first.
 */
export const sortNewestFirst = (entries: readonly HistoryEntry[]): HistoryEntry[] =>
  [...entries].sort((first, second) => second.createdAt - first.createdAt);

/**
 * Keeps at most `max` shown entries: past it, the oldest unpinned ones go first (0018). A pinned
 * entry is never dropped, so more than `max` pinned entries are all kept; deletion marks are kept,
 * since the purge of {@link purgeDeletionMarks} removes them.
 *
 * @returns The entries kept, in their order; the same array when none goes.
 * @example capEntries({ entries, max: 500 }) // the 500 newest, the pinned ones always included
 */
export const capEntries = ({
  entries,
  max = MAX_HISTORY_ENTRIES
}: CapEntriesParams): readonly HistoryEntry[] => {
  const shownCount = entries.filter(isShownEntry).length;
  let excess = shownCount - Math.max(max, 0);

  if (excess <= 0) {
    return entries;
  }

  const droppedIds = new Set<string>();

  for (let index = entries.length - 1; index >= 0 && excess > 0; index -= 1) {
    const entry = entries[index];
    const canDrop = isShownEntry(entry) && !entry.pinned;

    if (canDrop) {
      droppedIds.add(entry.id);
      excess -= 1;
    }
  }

  return entries.filter(entry => !droppedIds.has(entry.id));
};

/**
 * Removes the deletion marks older than 30 days, as the server purges them (0018).
 *
 * @returns The entries kept, in their order.
 */
export const purgeDeletionMarks = ({ entries, now }: PurgeDeletionMarksParams): HistoryEntry[] =>
  entries.filter(entry => {
    const isRecentEnough =
      entry.deletedAt === null || now - entry.deletedAt <= DELETION_MARK_LIFETIME_MS;

    return isRecentEnough;
  });

/**
 * Cleans the note typed by the user: the spaces around it removed, and cut to 60 characters, a
 * pair of surrogates counting as one.
 *
 * @param note - Note typed; any other value gives no note.
 * @returns The note, `''` for an empty one.
 * @example cleanNote('  TVA facture Dupont ') // 'TVA facture Dupont'
 */
export const cleanNote = (note: unknown): string => {
  if (typeof note !== 'string') {
    return '';
  }

  return [...note.trim()].slice(0, MAX_NOTE_LENGTH).join('').trim();
};
