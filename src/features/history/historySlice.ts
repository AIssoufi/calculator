import type { PayloadAction } from '@reduxjs/toolkit';

import { createPlainSlice, mergeState } from '../../utils/createPlainSlice';
import type { HistoryEntry, NewHistoryEntry, SessionRecording } from './types';
import {
  capEntries,
  cleanNote,
  createDeletionMark,
  isShownEntry,
  sortNewestFirst
} from './utils/entries';
import { createEntryId } from './utils/ids';

/** State of the history slice. */
export interface HistorySliceState {
  /** Entries, newest first, deletion marks included. */
  entries: HistoryEntry[];
  /**
   * Entries that the last deletion or « Tout effacer » removed, as they were before, which
   * « Annuler » puts back; `null` when there is nothing to put back.
   */
  lastRemoved: HistoryEntry[] | null;
  /** How this browser records its calculations in a shared session; `null` outside a session. */
  sessionRecording: SessionRecording | null;
  /**
   * First names of who pressed `=`, by identifier of the entries recorded from the session that
   * lives, which the screen shows: kept in memory only, never in the storage, and forgotten when
   * the session ends (écart #269).
   */
  sessionAuthorNames: Record<string, string>;
}

/** Part of the root state that the selectors of this slice read. */
interface HistoryRootState {
  /** State of this slice, under the key the store gives it. */
  history: HistorySliceState;
}

/** A cache of the last result of {@link selectShownEntries}. */
interface ShownEntriesCache {
  /** Stored entries last read; `null` before the first call. */
  stored: HistoryEntry[] | null;
  /** Entries shown among them. */
  shown: HistoryEntry[];
}

/** Payload of an action that changes the history at a given time. */
interface TimedPayload {
  /** When the change was made, in milliseconds since the epoch, which the entries keep. */
  at: number;
}

/** Payload of an action that changes one entry. */
interface EntryChangePayload extends TimedPayload {
  /** Identifier of the entry; an unknown or deleted entry is left as it is. */
  id: string;
}

/**
 * Meta of {@link addHistoryEntry}: what the screen shows of the entry, which the storage never
 * keeps.
 */
interface AddedEntryMeta {
  /** First name of who pressed `=` in a shared session; `null` when none was given. */
  authorName: string | null;
}

/** Payload of {@link saveHistoryNote}. */
interface NoteChangePayload extends EntryChangePayload {
  /** Note typed, which is trimmed and cut to 60 characters; `''` removes the note. */
  note: string;
}

/** Parameters of {@link saveHistoryNote}. */
interface SaveHistoryNoteParams {
  /** Identifier of the entry. */
  id: string;
  /** Note typed; `''` removes the note. */
  note: string;
}

/** Parameters of {@link pinHistoryEntry}. */
interface PinHistoryEntryParams {
  /** Identifier of the entry. */
  id: string;
  /**
   * Whether the entry is to be pinned: the action carries the pin the user chose, rather than a
   * toggle, so that it gives the same pin when applied twice, in this tab and to the history of
   * another.
   */
  pinned: boolean;
}

/** Payload of {@link pinHistoryEntry}. */
type PinChangePayload = EntryChangePayload & Pick<PinHistoryEntryParams, 'pinned'>;

/**
 * Creates the state of the slice with the entries read from the storage.
 *
 * @param entries - Entries, newest first. Defaults to none.
 * @returns The state, with nothing to put back.
 */
export const createHistoryState = (entries: readonly HistoryEntry[] = []): HistorySliceState => ({
  entries: [...entries],
  lastRemoved: null,
  sessionRecording: null,
  sessionAuthorNames: {}
});

/** Gives the time of a change. */
const prepareTimed = () => ({ payload: { at: Date.now() } });

/** Gives the identifier of the entry a change applies to, and its time. */
const prepareEntryChange = (id: string) => ({ payload: { id, at: Date.now() } });

/** Parameters of {@link findShownEntry}. */
interface FindShownEntryParams {
  /** State of the slice. */
  state: Readonly<HistorySliceState>;
  /** Identifier of the entry. */
  id: string;
}

/** Finds an entry shown in the list, which a change can apply to. */
const findShownEntry = ({ state, id }: FindShownEntryParams): HistoryEntry | undefined =>
  state.entries.find(entry => entry.id === id && isShownEntry(entry));

/** Parameters of {@link replaceEntry}. */
interface ReplaceEntryParams {
  /** State of the slice, which is left as it is. */
  state: Readonly<HistorySliceState>;
  /** Entry of the state to replace. */
  entry: HistoryEntry;
  /** Entry that takes its place. */
  replacement: HistoryEntry;
}

/**
 * Puts an entry in the place of another, in a new list of entries.
 *
 * @returns The new list, the other entries left as they are.
 */
const replaceEntry = ({ state, entry, replacement }: ReplaceEntryParams): HistoryEntry[] =>
  state.entries.map(stored => (stored === entry ? replacement : stored));

/**
 * Redux slice of the local history (T4): one entry per calculation, with the fields and the
 * deletion marks of decision 0018, at most 500 shown entries. A listener of the store adds the
 * calculations and writes the history to the local storage (decision 0019).
 */
export const historySlice = createPlainSlice({
  name: 'history',
  initialState: createHistoryState(),
  reducers: {
    /**
     * Adds a calculation at the top of the history, with the full value and the rounded mark of
     * its result and its note cleaned as a typed one, then keeps the 500 newest shown entries. The
     * first name of its author, from a shared session, goes in the meta, which the storage never
     * receives, and stays in memory with the identifier of the entry.
     */
    addHistoryEntry: {
      reducer: (state, action: PayloadAction<HistoryEntry, string, AddedEntryMeta>) => {
        const authorName = action.meta?.authorName;
        const entries = [...capEntries({ entries: [action.payload, ...state.entries] })];
        const sessionAuthorNames = authorName
          ? { ...state.sessionAuthorNames, [action.payload.id]: authorName }
          : state.sessionAuthorNames;

        return { ...state, entries, sessionAuthorNames };
      },
      prepare: (calculation: NewHistoryEntry) => {
        const at = Date.now();
        const { resultFullValue, author, authorName } = calculation;
        const entry: HistoryEntry = {
          id: createEntryId(),
          expression: calculation.expression,
          result: calculation.result,
          ...(resultFullValue === undefined ? {} : { resultFullValue }),
          isResultRounded: calculation.isResultRounded === true,
          ...(author === undefined ? {} : { author }),
          note: cleanNote(calculation.note),
          pinned: false,
          createdAt: at,
          updatedAt: at,
          deletedAt: null
        };

        const meta: AddedEntryMeta = { authorName: authorName?.trim() || null };

        return { payload: entry, meta };
      }
    },
    /**
     * Sets how this browser records its calculations, as a shared session goes online, loses its
     * connection or ends: `null` records them alone again, and forgets the first names of the
     * authors.
     */
    setSessionRecording: (state, action: PayloadAction<SessionRecording | null>) => {
      const sessionRecording = action.payload ?? null;
      const changes =
        sessionRecording === null
          ? { sessionRecording, sessionAuthorNames: {} }
          : { sessionRecording };

      return mergeState({ state, changes });
    },
    /** Saves the note of an entry, trimmed and cut to 60 characters; `''` removes it. */
    saveHistoryNote: {
      reducer: (state, action: PayloadAction<NoteChangePayload>) => {
        const { id, note, at } = action.payload;
        const entry = findShownEntry({ state, id });
        const cleanedNote = cleanNote(note);

        if (!entry || entry.note === cleanedNote) {
          return state;
        }

        const replacement = { ...entry, note: cleanedNote, updatedAt: at };

        return { ...state, entries: replaceEntry({ state, entry, replacement }) };
      },
      prepare: ({ id, note }: SaveHistoryNoteParams) => ({
        payload: { id, note, at: Date.now() }
      })
    },
    /** Pins or unpins an entry; an entry that already has that pin is left as it is. */
    pinHistoryEntry: {
      reducer: (state, action: PayloadAction<PinChangePayload>) => {
        const { id, pinned, at } = action.payload;
        const entry = findShownEntry({ state, id });

        if (!entry || entry.pinned === pinned) {
          return state;
        }

        const replacement = { ...entry, pinned, updatedAt: at };

        return { ...state, entries: replaceEntry({ state, entry, replacement }) };
      },
      prepare: ({ id, pinned }: PinHistoryEntryParams) => ({
        payload: { id, pinned, at: Date.now() }
      })
    },
    /**
     * Replaces an entry with its deletion mark, and keeps it as it was, in memory only, for
     * « Annuler ».
     */
    deleteHistoryEntry: {
      reducer: (state, action: PayloadAction<EntryChangePayload>) => {
        const entry = findShownEntry({ state, id: action.payload.id });

        if (!entry) {
          return state;
        }

        const mark = createDeletionMark({ ...entry, deletedAt: action.payload.at });

        return {
          ...state,
          lastRemoved: [entry],
          // The mark replaces the entry, so that no field of the calculation stays in it.
          entries: replaceEntry({ state, entry, replacement: mark })
        };
      },
      prepare: prepareEntryChange
    },
    /**
     * Replaces every shown entry, pinned ones included, with its deletion mark, and keeps them as
     * they were, in memory only, for « Annuler ».
     */
    clearHistory: {
      reducer: (state, action: PayloadAction<TimedPayload>) => {
        const shownEntries = state.entries.filter(isShownEntry);

        if (shownEntries.length === 0) {
          return state;
        }

        return {
          ...state,
          lastRemoved: shownEntries,
          entries: state.entries.map(entry =>
            isShownEntry(entry)
              ? createDeletionMark({ ...entry, deletedAt: action.payload.at })
              : entry
          )
        };
      },
      prepare: prepareTimed
    },
    /**
     * Puts back the entries the last deletion or « Tout effacer » removed, exactly as they were,
     * then keeps the 500 newest shown entries.
     */
    undoHistoryRemoval: state => {
      const removed = state.lastRemoved;

      if (!removed) {
        return state;
      }

      const removedIds = new Set(removed.map(entry => entry.id));
      const kept = state.entries.filter(entry => !removedIds.has(entry.id));

      return {
        ...state,
        entries: [...capEntries({ entries: sortNewestFirst([...kept, ...removed]) })],
        lastRemoved: null
      };
    },
    /**
     * Replaces the entries with those of the storage, as another tab wrote them or once a change of
     * this tab applied to them; what « Annuler » would put back in this tab is kept.
     */
    replaceHistoryEntries: (state, action: PayloadAction<HistoryEntry[]>) =>
      mergeState({ state, changes: { entries: action.payload } })
  }
});

export const {
  addHistoryEntry,
  clearHistory,
  deleteHistoryEntry,
  replaceHistoryEntries,
  saveHistoryNote,
  setSessionRecording,
  pinHistoryEntry,
  undoHistoryRemoval
} = historySlice.actions;

/**
 * Selects the first names of who pressed `=`, by identifier of the entries recorded from the
 * session that lives (écart #269).
 *
 * @param state - Root state of the store.
 * @returns The first names, by identifier of entry.
 */
export const selectSessionAuthorNames = (state: HistoryRootState): Record<string, string> =>
  state.history.sessionAuthorNames;

/**
 * Selects every entry of the history, deletion marks included, as the storage keeps them.
 *
 * @param state - Root state of the store.
 * @returns The entries, newest first.
 */
export const selectStoredEntries = (state: HistoryRootState): HistoryEntry[] =>
  state.history.entries;

/**
 * The stored entries {@link selectShownEntries} last read, and the shown ones it gave: a cache of
 * one, lighter than `createSelector` in the main script.
 */
const shownEntriesCache: ShownEntriesCache = {
  stored: null,
  shown: []
};

/**
 * Selects the entries shown in the list: the deletion marks left out. The same array comes back
 * while the entries do not change, so a component re-renders only on a change.
 *
 * @param state - Root state of the store.
 * @returns The entries shown, newest first.
 */
export const selectShownEntries = (state: HistoryRootState): HistoryEntry[] => {
  const { entries } = state.history;

  if (entries !== shownEntriesCache.stored) {
    shownEntriesCache.stored = entries;
    shownEntriesCache.shown = entries.filter(isShownEntry);
  }

  return shownEntriesCache.shown;
};

/**
 * Selects whether « Annuler » has something to put back.
 *
 * @param state - Root state of the store.
 * @returns Whether a deletion or « Tout effacer » removed entries since the last undo.
 */
export const selectCanUndoRemoval = (state: HistoryRootState): boolean =>
  state.history.lastRemoved !== null;

/** Reducer of the history slice, which the store holds under the `history` key. */
export default historySlice.reducer;
