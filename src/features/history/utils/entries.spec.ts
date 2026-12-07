import { DELETION_MARK_LIFETIME_MS, MAX_HISTORY_ENTRIES, MAX_NOTE_LENGTH } from '../constants';
import { createTestEntries, createTestEntry, TEST_NOW } from '../testUtils';
import {
  capEntries,
  cleanNote,
  createDeletionMark,
  isShownEntry,
  purgeDeletionMarks,
  sortNewestFirst
} from './entries';

describe('createDeletionMark', () => {
  it('keeps the identifier and the dates of the entry only, dated by its deletion', () => {
    const deletedAt = TEST_NOW + 1;

    expect(createDeletionMark({ id: 'entry', createdAt: TEST_NOW, deletedAt })).toEqual({
      id: 'entry',
      expression: [],
      result: '',
      note: '',
      pinned: false,
      createdAt: TEST_NOW,
      updatedAt: deletedAt,
      deletedAt
    });
  });

  it('makes a mark that is not shown', () => {
    expect(isShownEntry(createDeletionMark({ id: 'x', createdAt: 0, deletedAt: 0 }))).toBe(false);
  });
});

describe('isShownEntry', () => {
  it('is true for an entry without deletion mark, false for a deleted one', () => {
    expect(isShownEntry(createTestEntry())).toBe(true);
    expect(isShownEntry(createTestEntry({ deletedAt: TEST_NOW }))).toBe(false);
    expect(isShownEntry(createTestEntry({ deletedAt: 0 }))).toBe(false);
  });
});

describe('sortNewestFirst', () => {
  it('sorts from the newest calculation, without changing the array given', () => {
    const [newest, middle, oldest] = createTestEntries(3);
    const entries = [middle, oldest, newest];

    expect(sortNewestFirst(entries)).toEqual([newest, middle, oldest]);
    expect(entries).toEqual([middle, oldest, newest]);
  });

  it('keeps the order of entries made at the same millisecond', () => {
    const first = createTestEntry();
    const second = createTestEntry();

    expect(sortNewestFirst([first, second])).toEqual([first, second]);
  });

  it('gives an empty array for none', () => {
    expect(sortNewestFirst([])).toEqual([]);
  });
});

describe('capEntries', () => {
  it('keeps at most 500 shown entries by default, dropping the oldest', () => {
    const entries = createTestEntries(MAX_HISTORY_ENTRIES + 2);

    expect(capEntries({ entries })).toEqual(entries.slice(0, MAX_HISTORY_ENTRIES));
  });

  it('gives back the same array at the cap or below it', () => {
    const atCap = createTestEntries(MAX_HISTORY_ENTRIES);
    const empty: never[] = [];

    expect(capEntries({ entries: atCap })).toBe(atCap);
    expect(capEntries({ entries: empty })).toBe(empty);
  });

  it('drops the oldest unpinned entries first and keeps the pinned ones', () => {
    const [newest, middle, oldest] = createTestEntries(3);
    const pinnedOldest = { ...oldest, pinned: true };

    expect(capEntries({ entries: [newest, middle, pinnedOldest], max: 2 })).toEqual([
      newest,
      pinnedOldest
    ]);
  });

  it('keeps every pinned entry beyond the cap, and drops every unpinned one', () => {
    const entries = createTestEntries(4).map((entry, index) => ({ ...entry, pinned: index < 3 }));

    expect(capEntries({ entries, max: 2 })).toEqual(entries.slice(0, 3));
  });

  it('counts only the shown entries, and keeps the deletion marks', () => {
    const [shown, deleted, older] = createTestEntries(3);
    const mark = { ...deleted, deletedAt: TEST_NOW };

    expect(capEntries({ entries: [shown, mark, older], max: 2 })).toEqual([shown, mark, older]);
    expect(capEntries({ entries: [shown, mark, older], max: 1 })).toEqual([shown, mark]);
  });

  it('drops every unpinned entry for a cap of 0 or below', () => {
    const entries = createTestEntries(2);

    expect(capEntries({ entries, max: 0 })).toEqual([]);
    expect(capEntries({ entries, max: -3 })).toEqual([]);
  });
});

describe('purgeDeletionMarks', () => {
  it('removes the deletion marks older than 30 days', () => {
    const shown = createTestEntry({ createdAt: 0 });
    const recentMark = createTestEntry({ deletedAt: TEST_NOW - DELETION_MARK_LIFETIME_MS });
    const oldMark = createTestEntry({ deletedAt: TEST_NOW - DELETION_MARK_LIFETIME_MS - 1 });

    expect(purgeDeletionMarks({ entries: [shown, recentMark, oldMark], now: TEST_NOW })).toEqual([
      shown,
      recentMark
    ]);
  });

  it('keeps a mark dated after now, as from a clock set back', () => {
    const futureMark = createTestEntry({ deletedAt: TEST_NOW + DELETION_MARK_LIFETIME_MS * 2 });

    expect(purgeDeletionMarks({ entries: [futureMark], now: TEST_NOW })).toEqual([futureMark]);
  });
});

describe('cleanNote', () => {
  it('removes the spaces around the note', () => {
    expect(cleanNote('  TVA facture Dupont ')).toBe('TVA facture Dupont');
  });

  it('keeps a note of 60 characters, and cuts one of 61 to 60', () => {
    const sixty = 'a'.repeat(MAX_NOTE_LENGTH);

    expect(cleanNote(sixty)).toBe(sixty);
    expect(cleanNote(`${sixty}b`)).toBe(sixty);
  });

  it('counts an emoji or another pair of surrogates as one character, never cut in two', () => {
    const note = `${'a'.repeat(MAX_NOTE_LENGTH - 1)}😀😀`;

    expect(cleanNote(note)).toBe(`${'a'.repeat(MAX_NOTE_LENGTH - 1)}😀`);
  });

  it('removes a space left at the end by the cut', () => {
    expect(cleanNote(`${'a'.repeat(MAX_NOTE_LENGTH - 1)} b`)).toBe('a'.repeat(MAX_NOTE_LENGTH - 1));
  });

  it.each([[''], ['   '], [undefined], [null], [42], [{}]])('gives no note for %j', note => {
    expect(cleanNote(note)).toBe('');
  });
});
