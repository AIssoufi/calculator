import { describe, expect, it } from 'vitest';

import { HISTORY_STORAGE_KEY, SYNC_STORAGE_KEY } from '../constants';
import { createMemoryStorage } from '../testUtils';
import {
  enterAccountHistory,
  holdsAccountHistory,
  leaveAccountHistory,
  readDeviceHistoryText,
  wasImportOffered,
  writeImportOffered
} from './accountHistory';
import { DEVICE_HISTORY_STORAGE_KEY, IMPORT_OFFERED_STORAGE_KEY } from './constants';
import { createBrowserStorage } from './testUtils';
import type { SyncStorage } from './types';

/** The history of the device, as the storage keeps it. */
const DEVICE_TEXT = '{"version":1,"entries":[{"id":"device"}]}';

/** The text of an empty history. */
const EMPTY_TEXT = '{"version":1,"entries":[]}';

/** The state of a sync that never ran. */
const INITIAL_SYNC_TEXT = '{"version":1,"cursor":0,"pendingIds":[]}';

/** A storage that refuses every reading and every writing. */
const REFUSING_STORAGE: SyncStorage = {
  getItem: () => {
    throw new Error('refused');
  },
  setItem: () => {
    throw new Error('refused');
  }
};

describe('enterAccountHistory', () => {
  it('puts the history of the device aside and starts an empty account history', () => {
    const storage = createBrowserStorage({ [HISTORY_STORAGE_KEY]: DEVICE_TEXT });

    expect(enterAccountHistory(storage)).toBe(true);
    expect(storage.items.get(DEVICE_HISTORY_STORAGE_KEY)).toBe(DEVICE_TEXT);
    expect(storage.items.get(HISTORY_STORAGE_KEY)).toBe(EMPTY_TEXT);
    expect(storage.items.get(SYNC_STORAGE_KEY)).toBe(INITIAL_SYNC_TEXT);
    expect(holdsAccountHistory(storage)).toBe(true);
  });

  it('puts an empty history aside for a device that never kept one', () => {
    const storage = createBrowserStorage();

    expect(enterAccountHistory(storage)).toBe(true);
    expect(storage.items.get(DEVICE_HISTORY_STORAGE_KEY)).toBe(EMPTY_TEXT);
  });

  it('does nothing once the key holds the account history', () => {
    const storage = createBrowserStorage({
      [HISTORY_STORAGE_KEY]: '{"version":1,"entries":[{"id":"account"}]}',
      [SYNC_STORAGE_KEY]: '{"version":1,"cursor":5,"pendingIds":[]}'
    });
    const before = new Map(storage.items);

    expect(enterAccountHistory(storage)).toBe(false);
    expect(storage.items).toEqual(before);
  });

  it('never writes over a history of the device put aside by a sign-in that did not end', () => {
    const storage = createBrowserStorage({
      [HISTORY_STORAGE_KEY]: '{"version":1,"entries":[{"id":"left-over"}]}',
      [DEVICE_HISTORY_STORAGE_KEY]: DEVICE_TEXT
    });

    expect(enterAccountHistory(storage)).toBe(true);
    expect(storage.items.get(DEVICE_HISTORY_STORAGE_KEY)).toBe(DEVICE_TEXT);
    expect(storage.items.get(HISTORY_STORAGE_KEY)).toBe(EMPTY_TEXT);
  });

  it('does nothing without a storage, and survives one that refuses everything', () => {
    expect(enterAccountHistory(null)).toBe(false);
    expect(() => enterAccountHistory(REFUSING_STORAGE)).not.toThrow();
  });
});

describe('leaveAccountHistory', () => {
  it('gives the key back to the history of the device and forgets the sync', () => {
    const storage = createBrowserStorage({ [HISTORY_STORAGE_KEY]: DEVICE_TEXT });

    enterAccountHistory(storage);
    storage.items.set(HISTORY_STORAGE_KEY, '{"version":1,"entries":[{"id":"account"}]}');
    leaveAccountHistory(storage);

    expect(storage.items.get(HISTORY_STORAGE_KEY)).toBe(DEVICE_TEXT);
    expect(storage.items.has(DEVICE_HISTORY_STORAGE_KEY)).toBe(false);
    expect(storage.items.has(SYNC_STORAGE_KEY)).toBe(false);
    expect(holdsAccountHistory(storage)).toBe(false);
  });

  it('leaves an empty history when none was put aside', () => {
    const storage = createBrowserStorage({ [SYNC_STORAGE_KEY]: INITIAL_SYNC_TEXT });

    leaveAccountHistory(storage);

    expect(storage.items.get(HISTORY_STORAGE_KEY)).toBe(EMPTY_TEXT);
  });

  it('empties the keys of a storage without removeItem', () => {
    const storage = createMemoryStorage({ [HISTORY_STORAGE_KEY]: DEVICE_TEXT });

    enterAccountHistory(storage);
    leaveAccountHistory(storage);

    expect(storage.items.get(HISTORY_STORAGE_KEY)).toBe(DEVICE_TEXT);
    expect(storage.items.get(DEVICE_HISTORY_STORAGE_KEY)).toBe('');
    expect(holdsAccountHistory(storage)).toBe(false);
  });

  it('does nothing without a storage, and survives one that refuses everything', () => {
    expect(() => leaveAccountHistory(null)).not.toThrow();
    expect(() => leaveAccountHistory(REFUSING_STORAGE)).not.toThrow();
  });
});

describe('readDeviceHistoryText', () => {
  it('reads the history put aside', () => {
    const storage = createBrowserStorage({ [HISTORY_STORAGE_KEY]: DEVICE_TEXT });

    enterAccountHistory(storage);

    expect(readDeviceHistoryText(storage)).toBe(DEVICE_TEXT);
  });

  it('gives null without one, without a storage or when the storage refuses', () => {
    expect(readDeviceHistoryText(createBrowserStorage())).toBeNull();
    expect(readDeviceHistoryText(null)).toBeNull();
    expect(readDeviceHistoryText(REFUSING_STORAGE)).toBeNull();
  });
});

describe('the import offered once', () => {
  it('remembers that the import was offered on this device', () => {
    const storage = createBrowserStorage();

    expect(wasImportOffered(storage)).toBe(false);
    writeImportOffered(storage);

    expect(wasImportOffered(storage)).toBe(true);
    expect(storage.items.get(IMPORT_OFFERED_STORAGE_KEY)).toBe('1');
  });

  it('reads another value as never offered', () => {
    expect(wasImportOffered(createBrowserStorage({ [IMPORT_OFFERED_STORAGE_KEY]: 'yes' }))).toBe(
      false
    );
  });

  it('never offers it as offered without a storage, and survives a refusing one', () => {
    expect(wasImportOffered(null)).toBe(false);
    expect(wasImportOffered(REFUSING_STORAGE)).toBe(false);
    expect(() => writeImportOffered(null)).not.toThrow();
    expect(() => writeImportOffered(REFUSING_STORAGE)).not.toThrow();
  });
});
