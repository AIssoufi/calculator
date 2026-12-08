import { MAX_HISTORY_ENTRIES, MAX_NOTE_LENGTH } from './constants';
import historyReducer, {
  addHistoryEntry,
  clearHistory,
  createHistoryState,
  deleteHistoryEntry,
  type HistorySliceState,
  replaceHistoryEntries,
  saveHistoryNote,
  setSessionRecording,
  selectCanUndoRemoval,
  selectSessionAuthorNames,
  selectShownEntries,
  selectStoredEntries,
  pinHistoryEntry,
  undoHistoryRemoval
} from './historySlice';
import {
  createTestEntries,
  createTestEntry,
  PERCENT_EXPRESSION,
  TEST_AUTHOR,
  TEST_NOW
} from './testUtils';
import { createDeletionMark } from './utils/entries';

/** A time after {@link TEST_NOW}, at which the tests change the entries. */
const LATER = TEST_NOW + 1000;

/** Wraps the state of the slice in a root state, for the selectors. */
const toRoot = (history: HistorySliceState) => ({ history });

describe('historySlice', () => {
  beforeEach(() => {
    vi.spyOn(Date, 'now').mockReturnValue(LATER);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts with an empty history, nothing to put back and no session', () => {
    expect(historyReducer(undefined, { type: '@@init' })).toEqual({
      entries: [],
      lastRemoved: null,
      sessionRecording: null,
      sessionAuthorNames: {}
    });
  });

  describe('createHistoryState', () => {
    it('holds the entries read from the storage, in a new array', () => {
      const entries = createTestEntries(2);
      const state = createHistoryState(entries);

      expect(state).toEqual({
        entries,
        lastRemoved: null,
        sessionRecording: null,
        sessionAuthorNames: {}
      });
      expect(state.entries).not.toBe(entries);
    });
  });

  describe('addHistoryEntry', () => {
    it('adds the calculation at the top, with an identifier, its dates and no note', () => {
      const older = createTestEntry();
      const state = historyReducer(
        createHistoryState([older]),
        addHistoryEntry({ expression: PERCENT_EXPRESSION, result: '150' })
      );

      expect(state.entries).toEqual([
        {
          id: expect.stringMatching(/^[0-9a-f-]{36}$/),
          expression: PERCENT_EXPRESSION,
          result: '150',
          isResultRounded: false,
          note: '',
          pinned: false,
          createdAt: LATER,
          updatedAt: LATER,
          deletedAt: null
        },
        older
      ]);
    });

    it('keeps the full value and the mark of a rounded result (#182)', () => {
      const { payload } = addHistoryEntry({
        expression: PERCENT_EXPRESSION,
        result: '0.333333333333',
        resultFullValue: '0.3333333333333333',
        isResultRounded: true
      });

      expect(payload).toMatchObject({
        result: '0.333333333333',
        resultFullValue: '0.3333333333333333',
        isResultRounded: true
      });
    });

    it('marks an exact result as such, and keeps no full value it was not given', () => {
      const { payload } = addHistoryEntry({ expression: PERCENT_EXPRESSION, result: '150' });

      expect(payload.isResultRounded).toBe(false);
      expect(payload).not.toHaveProperty('resultFullValue');
    });

    it.each([
      ['trimmed', ' TVA facture Dupont ', 'TVA facture Dupont'],
      ['cut to 60 characters', `${'a'.repeat(MAX_NOTE_LENGTH)}b`, 'a'.repeat(MAX_NOTE_LENGTH)],
      ['left out when blank', '   ', ''],
      ['left out when missing', undefined, '']
    ])('keeps the note that comes with the calculation, %s', (_case, note, expected) => {
      const entry = addHistoryEntry({
        expression: PERCENT_EXPRESSION,
        result: '150',
        note
      }).payload;

      expect(entry.note).toBe(expected);
    });

    it('keeps who pressed `=` in a shared session', () => {
      const { payload } = addHistoryEntry({
        expression: PERCENT_EXPRESSION,
        result: '150',
        author: TEST_AUTHOR
      });

      expect(payload.author).toEqual(TEST_AUTHOR);
    });

    it('keeps no author for a calculation made alone', () => {
      const { payload } = addHistoryEntry({ expression: PERCENT_EXPRESSION, result: '150' });

      expect(payload).not.toHaveProperty('author');
    });

    it('keeps the first name of the author in memory, never in the entry (écart #269)', () => {
      const action = addHistoryEntry({
        expression: PERCENT_EXPRESSION,
        result: '150',
        author: TEST_AUTHOR,
        authorName: 'Sarah'
      });
      const state = historyReducer(createHistoryState(), action);

      expect(JSON.stringify(state.entries)).not.toContain('Sarah');
      expect(state.sessionAuthorNames).toEqual({ [action.payload.id]: 'Sarah' });
      expect(selectSessionAuthorNames(toRoot(state))).toBe(state.sessionAuthorNames);
    });

    it.each([
      ['no first name', undefined],
      ['an empty first name', ''],
      ['a blank first name', '   ']
    ])('keeps no first name for %s', (_case, authorName) => {
      const action = addHistoryEntry({
        expression: PERCENT_EXPRESSION,
        result: '150',
        author: TEST_AUTHOR,
        authorName
      });

      expect(historyReducer(createHistoryState(), action).sessionAuthorNames).toEqual({});
    });

    it('adds the entry, without first name, from an action that has no meta', () => {
      const { payload } = addHistoryEntry({ expression: PERCENT_EXPRESSION, result: '150' });
      const state = historyReducer(createHistoryState(), { type: addHistoryEntry.type, payload });

      expect(state.entries).toEqual([payload]);
      expect(state.sessionAuthorNames).toEqual({});
    });

    it('gives each entry its own identifier', () => {
      const calculation = { expression: PERCENT_EXPRESSION, result: '150' };
      const first = addHistoryEntry(calculation).payload;
      const second = addHistoryEntry(calculation).payload;

      expect(first.id).not.toBe(second.id);
    });

    it('keeps 500 shown entries, the oldest unpinned one going first', () => {
      const entries = createTestEntries(MAX_HISTORY_ENTRIES);
      const oldest = entries[entries.length - 1];
      entries[entries.length - 2] = { ...entries[entries.length - 2], pinned: true };

      const state = historyReducer(
        createHistoryState(entries),
        addHistoryEntry({ expression: PERCENT_EXPRESSION, result: '150' })
      );

      expect(selectShownEntries(toRoot(state))).toHaveLength(MAX_HISTORY_ENTRIES);
      expect(state.entries).not.toContainEqual(oldest);
      expect(state.entries).toContainEqual(entries[entries.length - 2]);
    });
  });

  describe('setSessionRecording', () => {
    const recording = { author: { ...TEST_AUTHOR, isSelf: true }, isOnline: true };

    it('keeps how a shared session records the calculations', () => {
      const state = historyReducer(createHistoryState(), setSessionRecording(recording));

      expect(state.sessionRecording).toEqual(recording);
    });

    it('ends it with null, and keeps the entries', () => {
      const entries = createTestEntries(2);
      const inSession = historyReducer(createHistoryState(entries), setSessionRecording(recording));
      const state = historyReducer(inSession, setSessionRecording(null));

      expect(state.sessionRecording).toBeNull();
      expect(state.entries).toEqual(entries);
    });

    it('forgets the first names once the session ends, not once it goes offline', () => {
      const added = historyReducer(
        historyReducer(createHistoryState(), setSessionRecording(recording)),
        addHistoryEntry({ expression: PERCENT_EXPRESSION, result: '150', authorName: 'Sarah' })
      );
      const offline = historyReducer(added, setSessionRecording({ ...recording, isOnline: false }));
      const ended = historyReducer(offline, setSessionRecording(null));

      expect(Object.values(offline.sessionAuthorNames)).toEqual(['Sarah']);
      expect(ended.sessionAuthorNames).toEqual({});
      expect(ended.entries).toEqual(added.entries);
    });

    it('stays when the entries change', () => {
      const inSession = historyReducer(createHistoryState(), setSessionRecording(recording));
      const state = historyReducer(inSession, replaceHistoryEntries(createTestEntries(1)));

      expect(state.sessionRecording).toEqual(recording);
    });
  });

  describe('saveHistoryNote', () => {
    it('saves the note, trimmed, and dates the change', () => {
      const entry = createTestEntry();
      const state = historyReducer(
        createHistoryState([entry]),
        saveHistoryNote({ id: entry.id, note: '  TVA facture Dupont ' })
      );

      expect(state.entries[0]).toEqual({
        ...entry,
        note: 'TVA facture Dupont',
        updatedAt: LATER
      });
    });

    it('cuts a note of 61 characters to 60', () => {
      const entry = createTestEntry();
      const state = historyReducer(
        createHistoryState([entry]),
        saveHistoryNote({ id: entry.id, note: 'n'.repeat(MAX_NOTE_LENGTH + 1) })
      );

      expect(state.entries[0].note).toBe('n'.repeat(MAX_NOTE_LENGTH));
    });

    it('removes the note for an empty or blank note', () => {
      const entry = createTestEntry({ note: 'Loyer' });
      const state = historyReducer(
        createHistoryState([entry]),
        saveHistoryNote({ id: entry.id, note: '   ' })
      );

      expect(state.entries[0]).toEqual({ ...entry, note: '', updatedAt: LATER });
    });

    it('leaves the entry and its date when the note does not change', () => {
      const entry = createTestEntry({ note: 'Loyer' });
      const before = createHistoryState([entry]);

      expect(historyReducer(before, saveHistoryNote({ id: entry.id, note: 'Loyer ' }))).toBe(
        before
      );
    });

    it('leaves an unknown or deleted entry', () => {
      const deleted = createTestEntry({ deletedAt: TEST_NOW });
      const before = createHistoryState([deleted]);

      expect(historyReducer(before, saveHistoryNote({ id: 'unknown', note: 'a' }))).toBe(before);
      expect(historyReducer(before, saveHistoryNote({ id: deleted.id, note: 'a' }))).toBe(before);
    });
  });

  describe('pinHistoryEntry', () => {
    it('pins an entry, then unpins it, dating each change', () => {
      const entry = createTestEntry();
      const pinned = historyReducer(
        createHistoryState([entry]),
        pinHistoryEntry({ id: entry.id, pinned: true })
      );
      const unpinned = historyReducer(pinned, pinHistoryEntry({ id: entry.id, pinned: false }));

      expect(pinned.entries[0]).toEqual({ ...entry, pinned: true, updatedAt: LATER });
      expect(unpinned.entries[0]).toEqual({ ...entry, pinned: false, updatedAt: LATER });
    });

    it('leaves an entry that already has the pin asked, as when applied twice', () => {
      const before = createHistoryState([createTestEntry({ pinned: true })]);
      const [entry] = before.entries;

      expect(historyReducer(before, pinHistoryEntry({ id: entry.id, pinned: true }))).toBe(before);
    });

    it('leaves an unknown or deleted entry', () => {
      const deleted = createTestEntry({ deletedAt: TEST_NOW });
      const before = createHistoryState([deleted]);

      expect(historyReducer(before, pinHistoryEntry({ id: 'unknown', pinned: true }))).toBe(before);
      expect(historyReducer(before, pinHistoryEntry({ id: deleted.id, pinned: true }))).toBe(
        before
      );
    });
  });

  describe('deleteHistoryEntry', () => {
    it('replaces the entry with its mark, and keeps it as it was for « Annuler »', () => {
      const [kept, deleted] = createTestEntries(2);
      const state = historyReducer(
        createHistoryState([kept, deleted]),
        deleteHistoryEntry(deleted.id)
      );

      expect(state.entries[1]).toEqual(
        createDeletionMark({ id: deleted.id, createdAt: deleted.createdAt, deletedAt: LATER })
      );
      expect(selectShownEntries(toRoot(state))).toEqual([kept]);
      expect(state.lastRemoved).toEqual([deleted]);
      expect(selectCanUndoRemoval(toRoot(state))).toBe(true);
    });

    it('keeps neither the full value nor the mark of the result in the mark (#182)', () => {
      const deleted = createTestEntry({
        result: '0.333333333333',
        resultFullValue: '0.3333333333333333',
        isResultRounded: true
      });
      const deletedState = historyReducer(
        createHistoryState([deleted]),
        deleteHistoryEntry(deleted.id)
      );
      const clearedState = historyReducer(createHistoryState([deleted]), clearHistory());
      const mark = createDeletionMark({
        id: deleted.id,
        createdAt: deleted.createdAt,
        deletedAt: LATER
      });

      expect(deletedState.entries).toEqual([mark]);
      expect(deletedState.entries[0]).not.toHaveProperty('resultFullValue');
      expect(clearedState.entries).toEqual([mark]);
      expect(clearedState.entries[0]).not.toHaveProperty('isResultRounded');
      expect(deletedState.lastRemoved).toEqual([deleted]);
    });

    it('leaves an unknown or already deleted entry', () => {
      const deleted = createTestEntry({ deletedAt: TEST_NOW });
      const before = createHistoryState([deleted]);

      expect(historyReducer(before, deleteHistoryEntry('unknown'))).toBe(before);
      expect(historyReducer(before, deleteHistoryEntry(deleted.id))).toBe(before);
    });
  });

  describe('clearHistory', () => {
    it('replaces every shown entry with its mark, pinned ones included, and keeps them for « Annuler »', () => {
      const pinned = createTestEntry({ pinned: true, note: 'Loyer partagé' });
      const shown = createTestEntry();
      const mark = createTestEntry({ deletedAt: TEST_NOW });
      const state = historyReducer(createHistoryState([pinned, shown, mark]), clearHistory());

      expect(selectShownEntries(toRoot(state))).toEqual([]);
      expect(state.entries).toEqual([
        createDeletionMark({ ...pinned, deletedAt: LATER }),
        createDeletionMark({ ...shown, deletedAt: LATER }),
        mark
      ]);
      expect(JSON.stringify(state.entries)).not.toContain('Loyer');
      expect(state.lastRemoved).toEqual([pinned, shown]);
    });

    it('does nothing on an empty history, so « Annuler » keeps what it had', () => {
      const before = createHistoryState([createTestEntry({ deletedAt: TEST_NOW })]);

      expect(historyReducer(before, clearHistory())).toBe(before);
    });
  });

  describe('undoHistoryRemoval', () => {
    it('puts back exactly the entry a deletion removed', () => {
      const entries = createTestEntries(3);
      const before = createHistoryState(entries);
      const deleted = historyReducer(before, deleteHistoryEntry(entries[1].id));
      const restored = historyReducer(deleted, undoHistoryRemoval());

      expect(restored).toEqual(before);
      expect(selectCanUndoRemoval(toRoot(restored))).toBe(false);
    });

    it('puts back exactly what « Tout effacer » removed, and keeps what came since', () => {
      const entries = [createTestEntry({ pinned: true, note: 'Loyer' }), ...createTestEntries(2)];
      const cleared = historyReducer(createHistoryState(entries), clearHistory());
      const added = historyReducer(
        cleared,
        addHistoryEntry({ expression: PERCENT_EXPRESSION, result: '150' })
      );
      const restored = historyReducer(added, undoHistoryRemoval());

      expect(restored.entries).toEqual([added.entries[0], ...entries]);
    });

    it('puts back the entry with its own dates and without deletion mark', () => {
      const entry = createTestEntry();
      const deleted = historyReducer(createHistoryState([entry]), deleteHistoryEntry(entry.id));

      expect(historyReducer(deleted, undoHistoryRemoval()).entries).toEqual([entry]);
    });

    it('does nothing when nothing was removed', () => {
      const before = createHistoryState(createTestEntries(1));

      expect(historyReducer(before, undoHistoryRemoval())).toBe(before);
    });
  });

  describe('replaceHistoryEntries', () => {
    it('takes the entries another tab wrote, and keeps what « Annuler » would put back', () => {
      const [deleted, ...others] = createTestEntries(3);
      const removed = historyReducer(createHistoryState([deleted]), deleteHistoryEntry(deleted.id));
      const replaced = historyReducer(removed, replaceHistoryEntries(others));

      expect(replaced).toEqual({
        entries: others,
        lastRemoved: [deleted],
        sessionRecording: null,
        sessionAuthorNames: {}
      });
    });
  });

  describe('selectors', () => {
    it('select the stored entries, deletion marks included, and the shown ones', () => {
      const shown = createTestEntry();
      const mark = createTestEntry({ deletedAt: TEST_NOW });
      const root = toRoot(createHistoryState([shown, mark]));

      expect(selectStoredEntries(root)).toEqual([shown, mark]);
      expect(selectShownEntries(root)).toEqual([shown]);
    });

    it('give the same array of shown entries while the entries do not change', () => {
      const root = toRoot(createHistoryState(createTestEntries(2)));

      expect(selectShownEntries(root)).toBe(selectShownEntries(root));
    });
  });
});
