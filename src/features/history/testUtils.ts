import type { HistoryAuthor, HistoryEntry, HistoryTerm } from './types';

/** Terms of `1250 × 12 %`, the calculation of the mockups. */
export const PERCENT_EXPRESSION: HistoryTerm[] = [
  { type: 'number', value: '1250' },
  { type: 'operator', operator: '*' },
  { type: 'percent', value: '12' }
];

/** Sarah, a guest who pressed `=` in another browser, as the history keeps her. */
export const TEST_AUTHOR: HistoryAuthor = { initial: 'S', color: 'peer-1', isSelf: false };

/** A local date of the tests: 7 December 2026 at 14:08, in the time zone of the machine. */
export const TEST_NOW = new Date(2026, 11, 7, 14, 8).getTime();

/** Milliseconds in a minute, between two entries of {@link createTestEntries}. */
export const MINUTE_MS = 60 * 1000;

let nextId = 0;

/**
 * Creates an entry of the history for a test: `1250 × 12 % = 150`, made at {@link TEST_NOW},
 * with an exact result, shown, unpinned and without note, with a new identifier, unless the
 * overrides say otherwise.
 *
 * @param overrides - Fields to change.
 * @returns The entry.
 */
export const createTestEntry = (overrides: Partial<HistoryEntry> = {}): HistoryEntry => {
  nextId += 1;

  return {
    id: `entry-${nextId}`,
    expression: PERCENT_EXPRESSION,
    result: '150',
    isResultRounded: false,
    note: '',
    pinned: false,
    createdAt: TEST_NOW,
    updatedAt: TEST_NOW,
    deletedAt: null,
    ...overrides
  };
};

/**
 * Creates an entry as the history kept it before #182, without the rounded mark of its result:
 * `1250 × 12 % = 150` unless the overrides say otherwise.
 *
 * @param overrides - Fields to change.
 * @returns The entry, without `isResultRounded`.
 */
export const createOldTestEntry = (overrides: Partial<HistoryEntry> = {}): HistoryEntry => {
  const entry = createTestEntry(overrides);

  delete entry.isResultRounded;

  return entry;
};

/**
 * Creates entries made one minute apart, the newest first, as the history keeps them.
 *
 * @param count - Number of entries.
 * @returns The entries, the first made at {@link TEST_NOW}.
 */
export const createTestEntries = (count: number): HistoryEntry[] =>
  Array.from({ length: count }, (_value, index) => {
    const createdAt = TEST_NOW - index * MINUTE_MS;
    return createTestEntry({ createdAt, updatedAt: createdAt });
  });

/**
 * A storage in memory, with the methods of the Web Storage API that the history uses.
 *
 * @param initial - Text held under each key at first.
 * @returns The storage, whose `items` the tests read.
 */
export const createMemoryStorage = (initial: Record<string, string> = {}) => {
  const items = new Map(Object.entries(initial));

  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    }
  };
};
