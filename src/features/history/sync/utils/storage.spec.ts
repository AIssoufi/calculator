import { describe, expect, it } from 'vitest';

import { MAX_HISTORY_ENTRIES } from '../../constants';
import { createMemoryStorage } from '../../testUtils';
import { SYNC_STORAGE_KEY } from '../../constants';
import { clearSyncState, parseSyncState, readSyncState, writeSyncState } from './storage';

/** A storage whose every call throws, as where the user blocks the storage of sites. */
const refusingStorage = {
  getItem: () => {
    throw new Error('SecurityError');
  },
  setItem: () => {
    throw new Error('QuotaExceededError');
  },
  removeItem: () => {
    throw new Error('SecurityError');
  }
};

/** The state of a first sync. */
const INITIAL_STATE = { cursor: 0, pendingIds: [] };

describe('parseSyncState', () => {
  it('reads the cursor and the queue', () => {
    expect(parseSyncState('{"version":1,"cursor":12,"pendingIds":["a","b"]}')).toEqual({
      cursor: 12,
      pendingIds: ['a', 'b']
    });
  });

  it('gives null when there is no state, or an empty one', () => {
    expect(parseSyncState(null)).toBeNull();
    expect(parseSyncState('')).toBeNull();
  });

  it.each([
    ['text that is no JSON', '{'],
    ['JSON that is no object', '[]'],
    ['null', 'null'],
    ['no version', '{"cursor":12,"pendingIds":[]}'],
    ['a newer version', '{"version":2,"cursor":12,"pendingIds":[]}'],
    ['a version as text', '{"version":"1","cursor":12,"pendingIds":[]}']
  ])('starts again for %s', (_name, text) => {
    expect(parseSyncState(text)).toEqual(INITIAL_STATE);
  });

  it.each([
    ['missing', undefined],
    ['negative', -1],
    ['decimal', 1.5],
    ['a text', '12'],
    ['past the safe integers', 2 ** 53]
  ])('asks for the whole history for a cursor %s, and keeps the queue', (_name, cursor) => {
    const text = JSON.stringify({ version: 1, cursor, pendingIds: ['a'] });

    expect(parseSyncState(text)).toEqual({ cursor: 0, pendingIds: ['a'] });
  });

  it('keeps each identifier of the queue once, and leaves out what is no identifier', () => {
    const text = JSON.stringify({ version: 1, cursor: 3, pendingIds: ['a', '', 7, null, 'a'] });

    expect(parseSyncState(text)).toEqual({ cursor: 3, pendingIds: ['a'] });
  });

  it('gives an empty queue for a queue that is no list', () => {
    expect(parseSyncState('{"version":1,"cursor":3,"pendingIds":"a"}')).toEqual({
      cursor: 3,
      pendingIds: []
    });
  });

  // « Tout effacer » of 500 entries, then of 500 more, queues 1,000 marks.
  it(`keeps a queue longer than the ${MAX_HISTORY_ENTRIES} entries shown, in its order`, () => {
    const pendingIds = Array.from({ length: 2 * MAX_HISTORY_ENTRIES }, (_value, index) =>
      String(index)
    );
    const state = parseSyncState(JSON.stringify({ version: 1, cursor: 0, pendingIds }));

    expect(state?.pendingIds).toEqual(pendingIds);
  });
});

describe('readSyncState and writeSyncState', () => {
  it('reads back the state written, under its key and its version', () => {
    const storage = createMemoryStorage();
    const state = { cursor: 42, pendingIds: ['a'] };

    expect(writeSyncState({ storage, state })).toBe(true);
    expect(JSON.parse(storage.items.get(SYNC_STORAGE_KEY) ?? '')).toEqual({
      version: 1,
      ...state
    });
    expect(readSyncState(storage)).toEqual(state);
  });

  it('reads no state from an empty storage, a missing one or one that refuses', () => {
    expect(readSyncState(createMemoryStorage())).toBeNull();
    expect(readSyncState(null)).toBeNull();
    expect(readSyncState(refusingStorage)).toBeNull();
  });

  it('writes nothing without a storage or to one that refuses', () => {
    const state = { cursor: 1, pendingIds: [] };

    expect(writeSyncState({ storage: null, state })).toBe(false);
    expect(writeSyncState({ storage: refusingStorage, state })).toBe(false);
  });
});

describe('clearSyncState', () => {
  it('takes the state away', () => {
    const items = new Map([[SYNC_STORAGE_KEY, '{"version":1,"cursor":1,"pendingIds":[]}']]);
    const removable = {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => {
        items.set(key, value);
      },
      removeItem: (key: string) => {
        items.delete(key);
      }
    };

    clearSyncState(removable);

    expect(items.has(SYNC_STORAGE_KEY)).toBe(false);
    expect(readSyncState(removable)).toBeNull();
  });

  it('empties the state of a storage that cannot take a key away', () => {
    const storage = createMemoryStorage({
      [SYNC_STORAGE_KEY]: '{"version":1,"cursor":1,"pendingIds":[]}'
    });

    clearSyncState(storage);

    expect(storage.items.get(SYNC_STORAGE_KEY)).toBe('');
    expect(readSyncState(storage)).toBeNull();
  });

  it('does nothing without a storage or with one that refuses', () => {
    expect(() => clearSyncState(null)).not.toThrow();
    expect(() => clearSyncState(refusingStorage)).not.toThrow();
  });
});
