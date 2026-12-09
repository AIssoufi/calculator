import { describe, expect, it, vi } from 'vitest';

import { MAX_CHANGES_PER_REQUEST } from '../constants';
import { createTestEntries, createTestEntry, TEST_NOW } from '../testUtils';
import type { HistoryEntry } from '../types';
import type { Fetch } from './api';
import { runSync } from './runSync';
import type { SyncState } from './types';

/** A stamp of the server. */
const STAMP = TEST_NOW + 1000;

/** An answer of the Worker, as JSON. */
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** The answer of `GET /api/history` with these changes. */
const changesAnswer = (entries: HistoryEntry[] = [], isFullHistory = false) =>
  json({ entries, cursor: STAMP, isFullHistory });

/** Parameters of {@link createDevice}. */
interface CreateDeviceParams {
  /** The entries of the browser. */
  entries?: HistoryEntry[];
  /** The state of the sync. */
  state?: SyncState;
  /** Answers each request, in their order; past the last, the network fails. */
  answers?: Array<(init: RequestInit | undefined) => Response | Promise<Response>>;
}

/** A browser whose entries, state and requests the tests read. */
const createDevice = ({
  entries = [],
  state = { cursor: 0, pendingIds: [] },
  answers = []
}: CreateDeviceParams) => {
  const device = {
    entries: entries as readonly HistoryEntry[],
    state,
    writeEntries: vi.fn((next: readonly HistoryEntry[]) => {
      device.entries = next;
    }),
    fetch: vi.fn<Fetch>(async (_input, init) => {
      const answerNext = answers.shift();

      if (!answerNext) {
        throw new TypeError('Failed to fetch');
      }

      return answerNext(init);
    })
  };

  return device;
};

/** Syncs a device once. */
const sync = (device: ReturnType<typeof createDevice>) =>
  runSync({
    readEntries: () => device.entries,
    readState: () => device.state,
    writeState: state => {
      device.state = state;
    },
    writeEntries: device.writeEntries,
    fetch: device.fetch,
    now: () => TEST_NOW
  });

/** The changes a `POST` carried. */
const sentIds = (init: RequestInit | undefined): string[] =>
  (JSON.parse(String(init?.body)) as { changes: HistoryEntry[] }).changes.map(entry => entry.id);

describe('runSync', () => {
  it('sends the queue, then merges the changes and keeps the new cursor', async () => {
    const [entry] = createTestEntries(1);
    const elsewhere = createTestEntry({ createdAt: TEST_NOW + 1, updatedAt: STAMP });
    const device = createDevice({
      entries: [entry],
      state: { cursor: 12, pendingIds: [entry.id] },
      answers: [() => json({ written: 1 }), () => changesAnswer([entry, elsewhere])]
    });

    expect(await sync(device)).toBe('synced');
    expect(device.fetch.mock.calls.map(([input]) => input)).toEqual([
      '/api/history',
      '/api/history?since=12'
    ]);
    expect(device.state).toEqual({ cursor: STAMP, pendingIds: [] });
    expect(device.entries).toEqual([elsewhere, entry]);
  });

  it('keeps the entries as they are when the server gives no change', async () => {
    const entries = createTestEntries(2);
    const device = createDevice({ entries, answers: [() => changesAnswer()] });

    expect(await sync(device)).toBe('synced');
    expect(device.writeEntries).not.toHaveBeenCalled();
    expect(device.state.cursor).toBe(STAMP);
  });

  it(`sends a long queue in parts of ${MAX_CHANGES_PER_REQUEST}, the oldest changes first`, async () => {
    const entries = createTestEntries(MAX_CHANGES_PER_REQUEST + 1);
    const pendingIds = entries.map(entry => entry.id);
    const sent: string[][] = [];
    const record = (init: RequestInit | undefined) => {
      sent.push(sentIds(init));
      return json({ written: sent.at(-1)?.length });
    };
    const device = createDevice({
      entries,
      state: { cursor: 0, pendingIds },
      answers: [record, record, () => changesAnswer(entries, true)]
    });

    expect(await sync(device)).toBe('synced');
    expect(sent).toEqual([pendingIds.slice(0, MAX_CHANGES_PER_REQUEST), [pendingIds.at(-1)]]);
    expect(device.state.pendingIds).toEqual([]);
  });

  it('keeps the part not sent when the network fails between two parts', async () => {
    const entries = createTestEntries(MAX_CHANGES_PER_REQUEST + 1);
    const pendingIds = entries.map(entry => entry.id);
    const device = createDevice({
      entries,
      state: { cursor: 5, pendingIds },
      answers: [() => json({ written: MAX_CHANGES_PER_REQUEST })]
    });

    expect(await sync(device)).toBe('offline');
    expect(device.state).toEqual({ cursor: 5, pendingIds: [pendingIds.at(-1)] });
    expect(device.writeEntries).not.toHaveBeenCalled();
  });

  it.each([
    ['signedOut', 401],
    ['failed', 500]
  ])('stops with %s, the queue kept, for a %i of the POST', async (failure, status) => {
    const [entry] = createTestEntries(1);
    const device = createDevice({
      entries: [entry],
      state: { cursor: 5, pendingIds: [entry.id] },
      answers: [() => json({}, status)]
    });

    expect(await sync(device)).toBe(failure);
    expect(device.state).toEqual({ cursor: 5, pendingIds: [entry.id] });
    expect(device.fetch).toHaveBeenCalledOnce();
  });

  it.each([
    ['offline', null],
    ['signedOut', 401],
    ['failed', 503]
  ])('stops with %s for the GET, the cursor and the entries kept', async (failure, status) => {
    const entries = createTestEntries(1);
    const answers = status === null ? [] : [() => json({}, status)];
    const device = createDevice({ entries, state: { cursor: 5, pendingIds: [] }, answers });

    expect(await sync(device)).toBe(failure);
    expect(device.state).toEqual({ cursor: 5, pendingIds: [] });
    expect(device.writeEntries).not.toHaveBeenCalled();
  });

  it('takes out of the queue an entry that is gone before sending anything', async () => {
    const [entry] = createTestEntries(1);
    const device = createDevice({
      entries: [entry],
      state: { cursor: 0, pendingIds: ['gone'] },
      answers: [() => changesAnswer()]
    });

    expect(await sync(device)).toBe('synced');
    expect(device.fetch).toHaveBeenCalledOnce();
    expect(device.state.pendingIds).toEqual([]);
  });

  it('keeps an entry changed while its change was on its way, which the next sync sends', async () => {
    const [entry] = createTestEntries(1);
    const edited = { ...entry, note: 'Pendant', updatedAt: TEST_NOW + 1 };
    const notes: string[] = [];
    const send = (init: RequestInit | undefined) => {
      notes.push((JSON.parse(String(init?.body)) as { changes: HistoryEntry[] }).changes[0].note);
      return json({ written: 1 });
    };
    const device = createDevice({
      entries: [entry],
      state: { cursor: 0, pendingIds: [entry.id] },
      answers: [
        init => {
          device.entries = [edited];
          return send(init);
        },
        () => changesAnswer(),
        send,
        () => changesAnswer()
      ]
    });

    // A part that leaves the queue no shorter stops the sending: the user may change the entry
    // again and again while it is on its way.
    expect(await sync(device)).toBe('synced');
    expect(device.fetch).toHaveBeenCalledTimes(2);
    expect(device.state.pendingIds).toEqual([entry.id]);

    expect(await sync(device)).toBe('synced');
    expect(notes).toEqual(['', 'Pendant']);
    expect(device.state.pendingIds).toEqual([]);
  });

  it('keeps the entries of the queue added while the changes were asked for', async () => {
    const [entry] = createTestEntries(1);
    const added = createTestEntry({ createdAt: TEST_NOW + 1 });
    const elsewhere = { ...added, note: 'Ailleurs', updatedAt: STAMP };
    const device = createDevice({
      entries: [entry],
      answers: [
        () => {
          device.entries = [added, entry];
          device.state = { ...device.state, pendingIds: [added.id] };
          return changesAnswer([elsewhere]);
        }
      ]
    });

    expect(await sync(device)).toBe('synced');
    expect(device.entries).toEqual([added, entry]);
    expect(device.state).toEqual({ cursor: STAMP, pendingIds: [added.id] });
  });
});
