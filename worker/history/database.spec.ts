import type { DatabaseSync } from 'node:sqlite';

import { DELETION_MARK_LIFETIME_MS } from '../../src/features/history/constants';
import {
  createTestEntry,
  PERCENT_EXPRESSION,
  TEST_AUTHOR,
  TEST_NOW
} from '../../src/features/history/testUtils';
import { createDeletionMark } from '../../src/features/history/utils/entries';
import { createTestDatabase, readRows } from '../auth/testUtils';
import { createFakeD1 } from '../testing/d1';
import { readChanges, readShownEntries, toEntry, writeChanges } from './database';

// The table of migrations/0002_history.sql, over node:sqlite, as the Worker reads and writes it.

const ADA = 'user-ada';
const GRACE = 'user-grace';

/** The users of the tests, whom each row of the history needs. */
const SEED_USERS = `
  INSERT INTO "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt")
    VALUES ('${ADA}', 'Ada', 'ada@example.org', 1, '2026-12-08', '2026-12-08'),
           ('${GRACE}', 'Grace', 'grace@example.org', 1, '2026-12-08', '2026-12-08');
`;

let sqlite: DatabaseSync;
let database: D1Database;

beforeEach(() => {
  sqlite = createTestDatabase();
  sqlite.exec(SEED_USERS);
  database = createFakeD1(sqlite);
});

afterEach(() => {
  sqlite.close();
});

describe('writeChanges and readChanges', () => {
  it('keeps an entry with every field, and gives it back with the stamp of the server', async () => {
    const entry = createTestEntry({
      note: 'TVA facture Dupont',
      pinned: true,
      author: TEST_AUTHOR,
      result: '0.333333333333',
      resultFullValue: '0.3333333333333333',
      isResultRounded: true,
      expression: [
        { type: 'number', value: '1' },
        { type: 'operator', operator: '/' },
        { type: 'number', value: '3' }
      ]
    });

    await writeChanges({ database, userId: ADA, changes: [entry], now: TEST_NOW + 5 });

    expect(await readChanges({ database, userId: ADA, since: 0 })).toEqual([
      { ...entry, updatedAt: TEST_NOW + 5 }
    ]);
  });

  it('keeps a deletion mark with its identifier and its dates only', async () => {
    const mark = createDeletionMark({ id: 'gone', createdAt: TEST_NOW, deletedAt: TEST_NOW + 1 });

    await writeChanges({ database, userId: ADA, changes: [mark], now: TEST_NOW + 2 });

    expect(await readChanges({ database, userId: ADA, since: 0 })).toEqual([
      { ...mark, updatedAt: TEST_NOW + 2 }
    ]);
  });

  it('gives each change a stamp later than every other of the user, whatever the clock says', async () => {
    const [first, second, third] = [createTestEntry(), createTestEntry(), createTestEntry()];

    await writeChanges({ database, userId: ADA, changes: [first, second], now: TEST_NOW });
    // A clock that went back, as the clocks of two machines of the server may.
    await writeChanges({ database, userId: ADA, changes: [third], now: TEST_NOW - 1000 });

    const stamps = (await readChanges({ database, userId: ADA, since: 0 })).map(
      entry => entry.updatedAt
    );

    expect(stamps).toEqual([TEST_NOW, TEST_NOW + 1, TEST_NOW + 2]);
  });

  it('gives the changes stamped after a stamp only, oldest first', async () => {
    const [old, recent] = [createTestEntry(), createTestEntry()];

    await writeChanges({ database, userId: ADA, changes: [old], now: TEST_NOW });
    await writeChanges({ database, userId: ADA, changes: [recent], now: TEST_NOW + 10 });

    expect(await readChanges({ database, userId: ADA, since: TEST_NOW })).toEqual([
      { ...recent, updatedAt: TEST_NOW + 10 }
    ]);
    expect(await readChanges({ database, userId: ADA, since: TEST_NOW + 10 })).toEqual([]);
  });

  it('replaces an entry with its latest change, its calculation date kept', async () => {
    const entry = createTestEntry();

    await writeChanges({ database, userId: ADA, changes: [entry], now: TEST_NOW });
    await writeChanges({
      database,
      userId: ADA,
      changes: [{ ...entry, note: 'Loyer', createdAt: TEST_NOW + 99 }],
      now: TEST_NOW + 10
    });

    expect(await readChanges({ database, userId: ADA, since: 0 })).toEqual([
      { ...entry, note: 'Loyer', updatedAt: TEST_NOW + 10 }
    ]);
  });

  it('lets an edition received after a deletion bring the entry back, as 0018 accepts', async () => {
    const entry = createTestEntry();
    const mark = createDeletionMark({ ...entry, deletedAt: TEST_NOW + 1 });

    await writeChanges({ database, userId: ADA, changes: [mark], now: TEST_NOW + 1 });
    await writeChanges({
      database,
      userId: ADA,
      changes: [{ ...entry, note: 'Gardé' }],
      now: TEST_NOW + 2
    });

    expect(await readChanges({ database, userId: ADA, since: 0 })).toEqual([
      { ...entry, note: 'Gardé', updatedAt: TEST_NOW + 2 }
    ]);
  });

  it('lets a deletion received after an edition delete the entry', async () => {
    const entry = createTestEntry();

    await writeChanges({ database, userId: ADA, changes: [entry], now: TEST_NOW });
    await writeChanges({
      database,
      userId: ADA,
      changes: [createDeletionMark({ ...entry, deletedAt: TEST_NOW + 5 })],
      now: TEST_NOW + 6
    });

    const [stored] = await readChanges({ database, userId: ADA, since: 0 });

    expect(stored).toMatchObject({ id: entry.id, deletedAt: TEST_NOW + 5, expression: [] });
  });

  it('keeps the rows of each user apart, even under the same identifier', async () => {
    const entry = createTestEntry({ id: 'shared-id' });

    await writeChanges({ database, userId: ADA, changes: [entry], now: TEST_NOW });
    await writeChanges({
      database,
      userId: GRACE,
      changes: [{ ...entry, note: 'Grace' }],
      now: TEST_NOW
    });

    expect(await readChanges({ database, userId: ADA, since: 0 })).toEqual([
      { ...entry, updatedAt: TEST_NOW }
    ]);
    expect((await readChanges({ database, userId: GRACE, since: 0 }))[0].note).toBe('Grace');
  });

  it('writes 500 entries in one transaction', async () => {
    const entries = Array.from({ length: 500 }, () => createTestEntry());

    await writeChanges({ database, userId: ADA, changes: entries, now: TEST_NOW });

    expect(await readChanges({ database, userId: ADA, since: 0 })).toHaveLength(500);
  });

  it('deletes the history of a deleted account at once, and only that one', async () => {
    await writeChanges({ database, userId: ADA, changes: [createTestEntry()], now: TEST_NOW });
    await writeChanges({ database, userId: GRACE, changes: [createTestEntry()], now: TEST_NOW });

    sqlite.exec(`DELETE FROM "user" WHERE "id" = '${ADA}'`);

    expect(readRows({ database: sqlite, table: 'history_entry' })).toEqual([
      expect.objectContaining({ userId: GRACE })
    ]);
  });

  it('writes nothing when one change fails', async () => {
    const valid = createTestEntry();

    await expect(
      writeChanges({ database, userId: 'nobody', changes: [valid], now: TEST_NOW })
    ).rejects.toThrow(/FOREIGN KEY/);

    expect(readRows({ database: sqlite, table: 'history_entry' })).toEqual([]);
  });
});

describe('the purge of the deletion marks', () => {
  it('deletes the marks stamped more than 30 days before a write, and only those', async () => {
    const oldMark = createDeletionMark({ id: 'old', createdAt: TEST_NOW, deletedAt: TEST_NOW });
    const recentMark = createDeletionMark({
      id: 'recent',
      createdAt: TEST_NOW,
      deletedAt: TEST_NOW
    });
    const oldEntry = createTestEntry();
    const later = TEST_NOW + DELETION_MARK_LIFETIME_MS + 1;

    await writeChanges({ database, userId: ADA, changes: [oldMark, oldEntry], now: TEST_NOW });
    await writeChanges({ database, userId: ADA, changes: [recentMark], now: later - 2 });
    await writeChanges({ database, userId: ADA, changes: [createTestEntry()], now: later });

    const ids = (await readChanges({ database, userId: ADA, since: 0 })).map(entry => entry.id);

    expect(ids).not.toContain('old');
    expect(ids).toEqual(expect.arrayContaining(['recent', oldEntry.id]));
  });

  it('keeps a mark stamped exactly 30 days before', async () => {
    const mark = createDeletionMark({ id: 'edge', createdAt: TEST_NOW, deletedAt: TEST_NOW });

    await writeChanges({ database, userId: ADA, changes: [mark], now: TEST_NOW });
    await writeChanges({
      database,
      userId: ADA,
      changes: [createTestEntry()],
      now: TEST_NOW + DELETION_MARK_LIFETIME_MS
    });

    const ids = (await readChanges({ database, userId: ADA, since: 0 })).map(entry => entry.id);

    expect(ids).toContain('edge');
  });

  it('never purges the marks of another user', async () => {
    const mark = createDeletionMark({ id: 'grace', createdAt: TEST_NOW, deletedAt: TEST_NOW });

    await writeChanges({ database, userId: GRACE, changes: [mark], now: TEST_NOW });
    await writeChanges({
      database,
      userId: ADA,
      changes: [createTestEntry()],
      now: TEST_NOW + 2 * DELETION_MARK_LIFETIME_MS
    });

    expect(await readChanges({ database, userId: GRACE, since: 0 })).toHaveLength(1);
  });

  it('reads the old marks through their own index, never the whole history', () => {
    const plan = sqlite
      .prepare(
        `EXPLAIN QUERY PLAN DELETE FROM "history_entry"
         WHERE "userId" = ?1 AND "deletedAt" IS NOT NULL AND "updatedAt" < ?2`
      )
      .all(ADA, TEST_NOW)
      .map(row => String(row.detail));

    expect(plan.join('\n')).toMatch(/history_entry_marks_idx/);
  });
});

describe('readShownEntries', () => {
  it('gives the entries shown, newest calculation first, without the marks', async () => {
    const older = createTestEntry({ createdAt: TEST_NOW - 1000 });
    const newer = createTestEntry({ createdAt: TEST_NOW });
    const mark = createDeletionMark({ id: 'gone', createdAt: TEST_NOW + 5, deletedAt: TEST_NOW });

    await writeChanges({ database, userId: ADA, changes: [older, mark, newer], now: TEST_NOW });

    expect((await readShownEntries({ database, userId: ADA })).map(entry => entry.id)).toEqual([
      newer.id,
      older.id
    ]);
  });

  it('gives none to a user without history', async () => {
    expect(await readShownEntries({ database, userId: GRACE })).toEqual([]);
  });
});

describe('toEntry', () => {
  /** A row of the table, as the database gives it. */
  const createRow = (changes: Record<string, unknown> = {}) => ({
    id: 'row',
    expression: JSON.stringify(PERCENT_EXPRESSION),
    result: '150',
    resultFullValue: null,
    isResultRounded: 0,
    author: null,
    note: '',
    pinned: 0,
    createdAt: TEST_NOW,
    updatedAt: TEST_NOW,
    deletedAt: null,
    ...changes
  });

  it('reads a row', () => {
    expect(toEntry(createRow())).toEqual({
      id: 'row',
      expression: PERCENT_EXPRESSION,
      result: '150',
      isResultRounded: false,
      note: '',
      pinned: false,
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
      deletedAt: null
    });
  });

  it('reads a row kept without the rounded mark as the storage reads it', () => {
    expect(toEntry(createRow({ isResultRounded: null }))).not.toHaveProperty('isResultRounded');
  });

  it.each([
    ['an expression that is not JSON', { expression: '[1,' }],
    ['an author that is not JSON', { author: '{' }],
    ['a result that is not a number', { result: 'Erreur' }],
    ['no expression', { expression: '[]' }]
  ])('refuses a row with %s', (_case, changes) => {
    expect(toEntry(createRow(changes))).toBeNull();
  });

  it('leaves out an author that does not read, the calculation kept', () => {
    expect(toEntry(createRow({ author: '{"initial":"too long"}' }))).not.toHaveProperty('author');
  });
});
