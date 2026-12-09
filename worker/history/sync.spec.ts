import type { DatabaseSync } from 'node:sqlite';

import type { UnknownAction } from '@reduxjs/toolkit';

import {
  DAY_MS,
  DELETION_MARK_LIFETIME_MS,
  MAX_CHANGES_PER_REQUEST,
  MAX_HISTORY_ENTRIES
} from '../../src/features/history/constants';
import historyReducer, {
  addHistoryEntry,
  clearHistory,
  createHistoryState,
  deleteHistoryEntry,
  type HistorySliceState,
  replaceHistoryEntries,
  saveHistoryNote,
  undoHistoryRemoval
} from '../../src/features/history/historySlice';
import type { Fetch } from '../../src/features/history/sync/api';
import { runSync } from '../../src/features/history/sync/runSync';
import type { SyncState } from '../../src/features/history/sync/types';
import { addPendingIds, findChangedIds } from '../../src/features/history/sync/utils/queue';
import { PERCENT_EXPRESSION, TEST_NOW } from '../../src/features/history/testUtils';
import { isShownEntry } from '../../src/features/history/utils/entries';
import { createTestDatabase } from '../auth/testUtils';
import { createFakeD1 } from '../testing/d1';
import { answerHistoryRequest } from './answer';

// The sync of the account history (decision 0018) from end to end: two devices of one user, each
// with the reducer of the history, its queue and the loop of the sync of the app, talk to the
// routes of the Worker over the database of the tests. Each device has its own clock, the server
// another one, as in life.

const SITE = 'https://calculator.issoufi.fr';
const ADA = 'user-ada';

const SEED_USER = `
  INSERT INTO "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt")
    VALUES ('${ADA}', 'Ada', 'ada@example.org', 1, '2026-12-08', '2026-12-08');
`;

/** How far the clock of the server runs ahead of the devices: their clocks do not matter. */
const SERVER_CLOCK_LEAD_MS = 5 * 60 * 1000;

/** How long a request takes on the clock of the server. */
const REQUEST_MS = 100;

/** Time between two calculations of the tests, on the clock of the devices. */
const CALCULATION_GAP_MS = 1000;

/**
 * The result of a calculation of the phone among those of the laptop, numbered from 0: a number, as
 * the Worker keeps no calculation whose result does not read.
 */
const PHONE_RESULT = '999999';

/** A device signed in to the account of Ada. */
interface Device {
  /** The state of its history slice. */
  history: HistorySliceState;
  /** The state of its sync, as its local storage keeps it. */
  sync: SyncState;
  /** Whether its network works. */
  isOnline: boolean;
  /** The user of its session cookie; `null` once the session ended. */
  userId: string | null;
  /** The requests it sent, as `METHOD path`. */
  requests: string[];
}

let sqlite: DatabaseSync;
let database: D1Database;
let serverNow: number;

/** Creates a device that never synced, online, signed in as Ada. */
const createDevice = (): Device => ({
  history: createHistoryState(),
  sync: { cursor: 0, pendingIds: [] },
  isOnline: true,
  userId: ADA,
  requests: []
});

/** The `fetch` of a device: the routes of the Worker, or a failure of the network offline. */
const createFetch =
  (device: Device): Fetch =>
  async (input, init) => {
    if (!device.isOnline) {
      throw new TypeError('Failed to fetch');
    }

    const request = new Request(new URL(String(input), SITE), init);

    device.requests.push(`${request.method} ${new URL(request.url).pathname}`);
    serverNow += REQUEST_MS;

    return answerHistoryRequest({ request, database, userId: device.userId, now: serverNow });
  };

/**
 * Does what the user does on a device, through the reducer of the history, and queues the entries
 * it changed, as the listener of the sync does.
 */
const act = (device: Device, action: UnknownAction) => {
  const before = device.history.entries;

  device.history = historyReducer(device.history, action);

  const ids = findChangedIds({ before, after: device.history.entries });

  device.sync = {
    ...device.sync,
    pendingIds: [...addPendingIds({ pendingIds: device.sync.pendingIds, ids })]
  };
};

/**
 * Makes a calculation on a device, whose result tells it apart, a second after the last one on its
 * clock, so that the newest comes first.
 */
const calculate = (device: Device, result: string) => {
  vi.setSystemTime(Date.now() + CALCULATION_GAP_MS);
  act(device, addHistoryEntry({ expression: PERCENT_EXPRESSION, result }));
};

/** Syncs a device once, with the loop of the app. */
const sync = (device: Device) =>
  runSync({
    readEntries: () => device.history.entries,
    readState: () => device.sync,
    writeState: state => {
      device.sync = state;
    },
    writeEntries: entries => {
      device.history = historyReducer(device.history, replaceHistoryEntries([...entries]));
    },
    fetch: createFetch(device)
  });

/** The entries a device shows, as `result` or `result · note`, newest first. */
const shown = (device: Device) =>
  device.history.entries
    .filter(isShownEntry)
    .map(entry => (entry.note === '' ? entry.result : `${entry.result} · ${entry.note}`));

/** Finds the identifier of the entry of a result on a device. */
const idOf = (device: Device, result: string) => {
  const entry = device.history.entries.find(candidate => candidate.result === result);

  if (!entry) {
    throw new Error(`No entry of ${result}.`);
  }

  return entry.id;
};

/** Moves the clocks of the devices and of the server forward. */
const wait = (milliseconds: number) => {
  vi.setSystemTime(Date.now() + milliseconds);
  serverNow += milliseconds;
};

let laptop: Device;
let phone: Device;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(TEST_NOW);
  serverNow = TEST_NOW + SERVER_CLOCK_LEAD_MS;
  sqlite = createTestDatabase();
  sqlite.exec(SEED_USER);
  database = createFakeD1(sqlite);
  laptop = createDevice();
  phone = createDevice();
});

afterEach(() => {
  sqlite.close();
  vi.useRealTimers();
});

describe('the sync of two devices of one account', () => {
  it('shows a calculation made on one device on the other, after their syncs', async () => {
    calculate(laptop, '150');

    expect(await sync(laptop)).toBe('synced');
    expect(laptop.sync.pendingIds).toEqual([]);
    expect(await sync(phone)).toBe('synced');
    expect(shown(phone)).toEqual(['150']);
    expect(phone.history.entries[0].id).toBe(laptop.history.entries[0].id);
  });

  it('sends nothing and asks for the changes alone when nothing is queued', async () => {
    expect(await sync(phone)).toBe('synced');
    expect(phone.requests).toEqual(['GET /api/history']);
  });

  it('gives the same history to both devices, whatever each did, once both synced twice', async () => {
    calculate(laptop, '1');
    calculate(phone, '2');
    await sync(laptop);
    await sync(phone);
    await sync(laptop);
    act(laptop, saveHistoryNote({ id: idOf(laptop, '2'), note: 'Du téléphone' }));
    act(phone, deleteHistoryEntry(idOf(phone, '1')));
    await sync(laptop);
    await sync(phone);
    await sync(laptop);

    expect(shown(laptop)).toEqual(['2 · Du téléphone']);
    expect(shown(phone)).toEqual(shown(laptop));
  });
});

describe('the sync offline, then online', () => {
  it('keeps the changes made offline in the queue, and sends them when the network returns', async () => {
    phone.isOnline = false;
    calculate(phone, '150');
    calculate(phone, '42');
    act(phone, saveHistoryNote({ id: idOf(phone, '150'), note: 'TVA' }));

    expect(await sync(phone)).toBe('offline');
    expect(shown(phone)).toEqual(['42', '150 · TVA']);
    expect(phone.sync.pendingIds).toHaveLength(2);

    phone.isOnline = true;

    expect(await sync(phone)).toBe('synced');
    expect(phone.sync.pendingIds).toEqual([]);

    await sync(laptop);

    expect(shown(laptop)).toEqual(['42', '150 · TVA']);
  });

  it('keeps the queue of a session that ended, and says so', async () => {
    calculate(phone, '150');
    phone.userId = null;

    expect(await sync(phone)).toBe('signedOut');
    expect(phone.sync.pendingIds).toHaveLength(1);
  });

  it('applies the changes made elsewhere meanwhile, and keeps those of the queue', async () => {
    calculate(laptop, '150');
    await sync(laptop);
    await sync(phone);
    phone.isOnline = false;
    calculate(phone, '42');
    calculate(laptop, '7');
    await sync(laptop);
    phone.isOnline = true;
    await sync(phone);

    expect(shown(phone)).toEqual(['7', '42', '150']);
  });
});

describe('two devices that change the same entry', () => {
  beforeEach(async () => {
    calculate(laptop, '150');
    await sync(laptop);
    await sync(phone);
  });

  it('keeps the change the server received last, even one made earlier offline (0018)', async () => {
    phone.isOnline = false;
    act(phone, saveHistoryNote({ id: idOf(phone, '150'), note: 'Hors ligne' }));
    wait(60_000);
    act(laptop, saveHistoryNote({ id: idOf(laptop, '150'), note: 'En ligne' }));
    await sync(laptop);
    phone.isOnline = true;
    await sync(phone);
    await sync(laptop);

    expect(shown(phone)).toEqual(['150 · Hors ligne']);
    expect(shown(laptop)).toEqual(['150 · Hors ligne']);
  });

  it('deletes the entry everywhere when the deletion arrives after the edition', async () => {
    act(laptop, saveHistoryNote({ id: idOf(laptop, '150'), note: 'TVA' }));
    await sync(laptop);
    act(phone, deleteHistoryEntry(idOf(phone, '150')));
    await sync(phone);
    await sync(laptop);

    expect(shown(phone)).toEqual([]);
    expect(shown(laptop)).toEqual([]);
  });

  it('brings the entry back everywhere when the edition arrives after the deletion', async () => {
    laptop.isOnline = false;
    act(laptop, saveHistoryNote({ id: idOf(laptop, '150'), note: 'TVA' }));
    act(phone, deleteHistoryEntry(idOf(phone, '150')));
    await sync(phone);

    expect(shown(phone)).toEqual([]);

    laptop.isOnline = true;
    await sync(laptop);
    await sync(phone);

    expect(shown(laptop)).toEqual(['150 · TVA']);
    expect(shown(phone)).toEqual(['150 · TVA']);
  });

  it('gives back on the other device what « Annuler » put back after « Tout effacer »', async () => {
    calculate(laptop, '42');
    act(laptop, clearHistory());
    await sync(laptop);
    await sync(phone);

    expect(shown(phone)).toEqual([]);

    act(laptop, undoHistoryRemoval());
    await sync(laptop);
    await sync(phone);

    expect(shown(phone)).toEqual(['42', '150']);
  });
});

describe('the purge of the deletion marks', () => {
  it('gives the whole history to a device away for more than 30 days, without the entries deleted meanwhile', async () => {
    calculate(laptop, '150');
    calculate(laptop, '42');
    await sync(laptop);
    await sync(phone);
    act(laptop, deleteHistoryEntry(idOf(laptop, '150')));
    await sync(laptop);
    wait(DELETION_MARK_LIFETIME_MS + DAY_MS);
    // A later change of the laptop purges the mark on the server.
    calculate(laptop, '7');
    await sync(laptop);

    const marks = sqlite
      .prepare('select count(*) as count from history_entry where "deletedAt" is not null')
      .get() as { count: number };

    expect(marks.count).toBe(0);
    expect(shown(phone)).toEqual(['42', '150']);

    phone.isOnline = false;
    calculate(phone, '9');
    phone.isOnline = true;
    await sync(phone);

    expect(shown(phone)).toEqual(['9', '7', '42']);
    expect(shown(laptop)).not.toContain('9');
    await sync(laptop);
    expect(shown(laptop)).toEqual(['9', '7', '42']);
  });
});

describe('a long history', () => {
  it(`sends ${MAX_HISTORY_ENTRIES} calculations made offline in parts of ${MAX_CHANGES_PER_REQUEST}, which the other device gets whole`, async () => {
    phone.isOnline = false;

    for (let index = 0; index < MAX_HISTORY_ENTRIES; index += 1) {
      calculate(phone, String(index));
    }

    phone.isOnline = true;

    expect(await sync(phone)).toBe('synced');
    expect(phone.requests).toEqual([
      ...Array.from(
        { length: MAX_HISTORY_ENTRIES / MAX_CHANGES_PER_REQUEST },
        () => 'POST /api/history'
      ),
      'GET /api/history'
    ]);
    expect(phone.sync.pendingIds).toEqual([]);

    await sync(laptop);

    expect(shown(laptop)).toHaveLength(MAX_HISTORY_ENTRIES);
    expect(shown(laptop)).toEqual(shown(phone));
  });

  it(`keeps the ${MAX_HISTORY_ENTRIES} newest on a device when the account holds more`, async () => {
    for (let index = 0; index < MAX_HISTORY_ENTRIES; index += 1) {
      calculate(laptop, String(index));
    }

    await sync(laptop);
    calculate(phone, PHONE_RESULT);
    await sync(phone);

    expect(shown(phone)).toHaveLength(MAX_HISTORY_ENTRIES);
    expect(shown(phone)[0]).toBe(PHONE_RESULT);
    expect(shown(phone)).not.toContain('0');
  });
});
