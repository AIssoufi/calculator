import { describe, expect, it } from 'vitest';

import { DELETION_MARK_LIFETIME_MS, MAX_HISTORY_ENTRIES } from '../../constants';
import { createTestEntries, createTestEntry, MINUTE_MS, TEST_NOW } from '../../testUtils';
import { createDeletionMark, isShownEntry } from '../../utils/entries';
import { mergeServerChanges, type MergeServerChangesParams } from './merge';

/** A stamp of the server, later than every local date of the tests. */
const STAMP = TEST_NOW + 10 * MINUTE_MS;

/** Merges with the defaults of an incremental sync, nothing queued, at {@link TEST_NOW}. */
const merge = (params: Partial<MergeServerChangesParams>) =>
  mergeServerChanges({
    entries: [],
    changes: [],
    isFullHistory: false,
    pendingIds: [],
    now: TEST_NOW,
    ...params
  });

describe('mergeServerChanges, after the changes since the last sync', () => {
  it('adds a calculation made on another device, at its place among the newest first', () => {
    const [newest, oldest] = createTestEntries(2);
    const between = createTestEntry({ createdAt: newest.createdAt - 1, updatedAt: STAMP });

    expect(merge({ entries: [newest, oldest], changes: [between] })).toEqual([
      newest,
      between,
      oldest
    ]);
  });

  it('replaces an entry with the version of the server', () => {
    const [entry, other] = createTestEntries(2);
    const noted = { ...entry, note: 'TVA', updatedAt: STAMP };

    expect(merge({ entries: [entry, other], changes: [noted] })).toEqual([noted, other]);
  });

  it('applies a deletion made elsewhere as a mark, which hides the entry', () => {
    const [entry] = createTestEntries(1);
    const mark = { ...createDeletionMark({ ...entry, deletedAt: TEST_NOW }), updatedAt: STAMP };
    const merged = merge({ entries: [entry], changes: [mark] });

    expect(merged).toEqual([mark]);
    expect(merged.filter(isShownEntry)).toEqual([]);
  });

  it('brings back an entry edited after its deletion, as the server kept it', () => {
    const [entry] = createTestEntries(1);
    const mark = createDeletionMark({ ...entry, deletedAt: TEST_NOW });
    const edited = { ...entry, note: 'TVA', updatedAt: STAMP };

    expect(merge({ entries: [mark], changes: [edited] })).toEqual([edited]);
  });

  it('keeps the last of several versions of an entry, the changes being oldest first', () => {
    const [entry] = createTestEntries(1);
    const first = { ...entry, note: 'Un', updatedAt: STAMP };
    const last = { ...entry, note: 'Deux', updatedAt: STAMP + 1 };

    expect(merge({ entries: [entry], changes: [first, last] })).toEqual([last]);
  });

  it('keeps the version of the browser for an entry still in the queue', () => {
    const [entry] = createTestEntries(1);
    const localEdit = { ...entry, note: 'Hors ligne', updatedAt: TEST_NOW + 1 };
    const elsewhere = { ...entry, note: 'Ailleurs', updatedAt: STAMP };

    expect(merge({ entries: [localEdit], changes: [elsewhere], pendingIds: [entry.id] })).toEqual([
      localEdit
    ]);
  });

  it('keeps a deletion of the browser still in the queue over an edition made elsewhere', () => {
    const [entry] = createTestEntries(1);
    const mark = createDeletionMark({ ...entry, deletedAt: TEST_NOW + 1 });
    const elsewhere = { ...entry, note: 'Ailleurs', updatedAt: STAMP };

    expect(merge({ entries: [mark], changes: [elsewhere], pendingIds: [entry.id] })).toEqual([
      mark
    ]);
  });

  it('gives the same array when there is no change, or only changes of queued entries', () => {
    const entries = createTestEntries(2);
    const elsewhere = { ...entries[0], note: 'Ailleurs', updatedAt: STAMP };

    expect(merge({ entries })).toBe(entries);
    expect(merge({ entries, changes: [elsewhere], pendingIds: [entries[0].id] })).toBe(entries);
  });

  it('fills an empty history', () => {
    const changes = createTestEntries(2).reverse();

    expect(merge({ changes })).toEqual([changes[1], changes[0]]);
  });
});

describe('mergeServerChanges, after the whole history', () => {
  it('replaces the entries of the browser with those of the server', () => {
    const [kept, deletedElsewhere] = createTestEntries(2);
    const server = { ...kept, updatedAt: STAMP };

    expect(
      merge({ entries: [kept, deletedElsewhere], changes: [server], isFullHistory: true })
    ).toEqual([server]);
  });

  it('keeps the entries of the queue, made offline, which the server does not know yet', () => {
    const [offline, deletedElsewhere] = createTestEntries(2);

    expect(
      merge({
        entries: [offline, deletedElsewhere],
        changes: [],
        isFullHistory: true,
        pendingIds: [offline.id]
      })
    ).toEqual([offline]);
  });

  it('empties the history of the browser when the account has none and nothing is queued', () => {
    expect(merge({ entries: createTestEntries(3), isFullHistory: true })).toEqual([]);
  });

  it('gives a new array even when the history is the same', () => {
    const entries = createTestEntries(2);
    const merged = merge({ entries, changes: [...entries].reverse(), isFullHistory: true });

    expect(merged).not.toBe(entries);
    expect(merged).toEqual(entries);
  });
});

describe('mergeServerChanges, purge and cap', () => {
  it('drops the deletion marks older than 30 days, and keeps one of exactly 30 days', () => {
    const [old, limit] = createTestEntries(2);
    const oldMark = createDeletionMark({
      ...old,
      deletedAt: TEST_NOW - DELETION_MARK_LIFETIME_MS - 1
    });
    const limitMark = createDeletionMark({
      ...limit,
      deletedAt: TEST_NOW - DELETION_MARK_LIFETIME_MS
    });

    expect(merge({ changes: [oldMark, limitMark], isFullHistory: true })).toEqual([limitMark]);
  });

  it(`keeps the ${MAX_HISTORY_ENTRIES} newest shown entries, and the pinned ones`, () => {
    const local = createTestEntries(MAX_HISTORY_ENTRIES);
    const oldestPinned = { ...local[MAX_HISTORY_ENTRIES - 1], pinned: true };
    const entries = [...local.slice(0, -1), oldestPinned];
    const newer = createTestEntry({ createdAt: TEST_NOW + MINUTE_MS, updatedAt: STAMP });
    const merged = merge({ entries, changes: [newer] });

    expect(merged.filter(isShownEntry)).toHaveLength(MAX_HISTORY_ENTRIES);
    expect(merged[0]).toBe(newer);
    expect(merged).toContain(oldestPinned);
    expect(merged).not.toContain(local[MAX_HISTORY_ENTRIES - 2]);
  });

  it(`merges ${MAX_HISTORY_ENTRIES} entries of the server into ${MAX_HISTORY_ENTRIES} of the browser`, () => {
    const local = createTestEntries(MAX_HISTORY_ENTRIES);
    const server = createTestEntries(MAX_HISTORY_ENTRIES).map(entry => ({
      ...entry,
      createdAt: entry.createdAt + MINUTE_MS / 2,
      updatedAt: STAMP
    }));
    const fromServer = new Set(server);
    const merged = merge({ entries: local, changes: server });

    // Each entry of the server is 30 s newer than the local one of its rank: they alternate.
    expect(merged).toHaveLength(MAX_HISTORY_ENTRIES);
    expect(merged[0]).toBe(server[0]);
    expect(merged[1]).toBe(local[0]);
    expect(merged.filter(entry => fromServer.has(entry))).toHaveLength(MAX_HISTORY_ENTRIES / 2);
  });
});
