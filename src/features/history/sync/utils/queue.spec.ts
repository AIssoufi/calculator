import { describe, expect, it } from 'vitest';

import { MAX_CHANGES_PER_REQUEST, MAX_HISTORY_ENTRIES } from '../../constants';
import { createTestEntries, createTestEntry, TEST_NOW } from '../../testUtils';
import { capEntries, createDeletionMark } from '../../utils/entries';
import { addPendingIds, findChangedIds, removeSentIds, takeChanges } from './queue';

describe('findChangedIds', () => {
  it('finds a calculation added at the top', () => {
    const [kept] = createTestEntries(1);
    const added = createTestEntry();

    expect(findChangedIds({ before: [kept], after: [added, kept] })).toEqual([added.id]);
  });

  it('finds an entry whose note, pin or deletion changed, and only it', () => {
    const [first, second, third] = createTestEntries(3);
    const noted = { ...first, note: 'TVA', updatedAt: TEST_NOW + 1 };
    const pinned = { ...second, pinned: true, updatedAt: TEST_NOW + 1 };
    const deleted = createDeletionMark({ ...third, deletedAt: TEST_NOW + 1 });

    expect(
      findChangedIds({ before: [first, second, third], after: [noted, second, third] })
    ).toEqual([first.id]);
    expect(
      findChangedIds({ before: [first, second, third], after: [first, pinned, deleted] })
    ).toEqual([second.id, third.id]);
  });

  it('finds every entry « Tout effacer » marked and every one « Annuler » put back', () => {
    const entries = createTestEntries(3);
    const marks = entries.map(entry => createDeletionMark({ ...entry, deletedAt: TEST_NOW + 1 }));

    expect(findChangedIds({ before: entries, after: marks })).toEqual(entries.map(e => e.id));
    expect(findChangedIds({ before: marks, after: entries })).toEqual(entries.map(e => e.id));
  });

  it('leaves out an entry the cap of 500 dropped: the server keeps it', () => {
    const entries = createTestEntries(MAX_HISTORY_ENTRIES);
    const added = createTestEntry({ createdAt: TEST_NOW + 1 });
    const after = [...capEntries({ entries: [added, ...entries] })];

    expect(after).toHaveLength(MAX_HISTORY_ENTRIES);
    expect(findChangedIds({ before: entries, after })).toEqual([added.id]);
  });

  it('finds nothing when the entries are the same, or both lists are empty', () => {
    const entries = createTestEntries(2);

    expect(findChangedIds({ before: entries, after: [...entries] })).toEqual([]);
    expect(findChangedIds({ before: [], after: [] })).toEqual([]);
  });

  it('finds nothing in entries read again from the storage, new objects of the same version', () => {
    const entries = createTestEntries(3);
    const readAgain = JSON.parse(JSON.stringify(entries)) as typeof entries;
    const added = createTestEntry();

    expect(findChangedIds({ before: entries, after: readAgain })).toEqual([]);
    expect(findChangedIds({ before: entries, after: [added, ...readAgain] })).toEqual([added.id]);
  });

  it('finds an entry whose only change is its update date', () => {
    const [entry] = createTestEntries(1);

    expect(
      findChangedIds({ before: [entry], after: [{ ...entry, updatedAt: TEST_NOW + 1 }] })
    ).toEqual([entry.id]);
  });

  it('finds every entry when there was none before', () => {
    const entries = createTestEntries(2);

    expect(findChangedIds({ before: [], after: entries })).toEqual(entries.map(e => e.id));
  });
});

describe('addPendingIds', () => {
  it('adds new identifiers at the end, each once', () => {
    expect(addPendingIds({ pendingIds: ['a'], ids: ['b', 'c', 'b'] })).toEqual(['a', 'b', 'c']);
  });

  it('keeps the place of an identifier already queued', () => {
    expect(addPendingIds({ pendingIds: ['a', 'b'], ids: ['a', 'c'] })).toEqual(['a', 'b', 'c']);
  });

  it('gives the same array when nothing is new', () => {
    const pendingIds = ['a', 'b'];

    expect(addPendingIds({ pendingIds, ids: ['b', 'a'] })).toBe(pendingIds);
    expect(addPendingIds({ pendingIds, ids: [] })).toBe(pendingIds);
  });

  it('fills an empty queue', () => {
    expect(addPendingIds({ pendingIds: [], ids: ['a'] })).toEqual(['a']);
  });
});

describe('takeChanges', () => {
  it('takes the latest version of each queued entry, in the order of the queue', () => {
    const [first, second, third] = createTestEntries(3);
    const mark = createDeletionMark({ ...second, deletedAt: TEST_NOW + 1 });

    expect(
      takeChanges({ entries: [first, mark, third], pendingIds: [third.id, second.id] })
    ).toEqual([third, mark]);
  });

  it('skips an identifier whose entry is gone', () => {
    const [entry] = createTestEntries(1);

    expect(takeChanges({ entries: [entry], pendingIds: ['gone', entry.id] })).toEqual([entry]);
  });

  it(`takes at most ${MAX_CHANGES_PER_REQUEST} changes, the oldest first`, () => {
    const entries = createTestEntries(MAX_CHANGES_PER_REQUEST + 1);
    const pendingIds = entries.map(entry => entry.id);
    const changes = takeChanges({ entries, pendingIds });

    expect(changes).toHaveLength(MAX_CHANGES_PER_REQUEST);
    expect(changes[0]).toBe(entries[0]);
    expect(changes.at(-1)).toBe(entries[MAX_CHANGES_PER_REQUEST - 1]);
  });

  it('takes the number asked, and nothing for 0 or a negative number', () => {
    const entries = createTestEntries(3);
    const pendingIds = entries.map(entry => entry.id);

    expect(takeChanges({ entries, pendingIds, max: 2 })).toEqual(entries.slice(0, 2));
    expect(takeChanges({ entries, pendingIds, max: 0 })).toEqual([]);
    expect(takeChanges({ entries, pendingIds, max: -1 })).toEqual([]);
  });

  it('takes nothing from an empty queue or an empty history', () => {
    const entries = createTestEntries(2);

    expect(takeChanges({ entries, pendingIds: [] })).toEqual([]);
    expect(takeChanges({ entries: [], pendingIds: ['a'] })).toEqual([]);
  });
});

describe('removeSentIds', () => {
  it('takes out the entries the server received as they stand', () => {
    const [first, second] = createTestEntries(2);

    expect(
      removeSentIds({
        pendingIds: [first.id, second.id],
        sent: [first],
        entries: [first, second]
      })
    ).toEqual([second.id]);
  });

  it('keeps an entry changed again while its change was on its way', () => {
    const [entry] = createTestEntries(1);
    const variants = [
      { ...entry, note: 'TVA' },
      { ...entry, pinned: true },
      { ...entry, updatedAt: TEST_NOW + 1 },
      createDeletionMark({ ...entry, deletedAt: TEST_NOW + 1 })
    ];

    for (const changed of variants) {
      expect(removeSentIds({ pendingIds: [entry.id], sent: [entry], entries: [changed] })).toEqual([
        entry.id
      ]);
    }
  });

  it('takes out an entry put back as it was sent, by « Annuler » or from another tab', () => {
    const [entry] = createTestEntries(1);

    expect(
      removeSentIds({ pendingIds: [entry.id], sent: [entry], entries: [{ ...entry }] })
    ).toEqual([]);
  });

  it('takes out an entry that is gone, sent or not', () => {
    const [first, second] = createTestEntries(2);

    expect(
      removeSentIds({ pendingIds: [first.id, second.id], sent: [first], entries: [] })
    ).toEqual([]);
  });

  it('keeps the entries queued while the changes were on their way, in their order', () => {
    const [first, second, third] = createTestEntries(3);

    expect(
      removeSentIds({
        pendingIds: [third.id, first.id, second.id],
        sent: [first],
        entries: [first, second, third]
      })
    ).toEqual([third.id, second.id]);
  });

  it('gives an empty queue for an empty queue', () => {
    const [entry] = createTestEntries(1);

    expect(removeSentIds({ pendingIds: [], sent: [entry], entries: [entry] })).toEqual([]);
  });
});
