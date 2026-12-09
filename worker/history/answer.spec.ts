import type { DatabaseSync } from 'node:sqlite';

import {
  DELETION_MARK_LIFETIME_MS,
  MAX_CHANGES_PER_REQUEST
} from '../../src/features/history/constants';
import { createTestEntry, TEST_NOW } from '../../src/features/history/testUtils';
import type {
  HistoryChangesResponse,
  HistoryWriteResponse
} from '../../src/features/history/types';
import { createDeletionMark } from '../../src/features/history/utils/entries';
import { createTestDatabase } from '../auth/testUtils';
import { NO_STORE_CACHE_CONTROL } from '../constants';
import { createFakeD1 } from '../testing/d1';
import { CSV_CONTENT_DISPOSITION, CSV_CONTENT_TYPE, MAX_REQUEST_BYTES } from './constants';
import { answerHistoryRequest, readSince, toChange } from './answer';

// The routes of the history (decision 0018), on the database of the tests, for a signed-in user.

const SITE = 'https://calculator.issoufi.fr';
const ADA = 'user-ada';

const SEED_USER = `
  INSERT INTO "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt")
    VALUES ('${ADA}', 'Ada', 'ada@example.org', 1, '2026-12-08', '2026-12-08');
`;

/** The headers of a `POST` of the app. */
const JSON_HEADERS = { 'Content-Type': 'application/json' };

let sqlite: DatabaseSync;
let database: D1Database;

/** Parameters of {@link send}. */
interface SendParams {
  /** The path, with its query. */
  path: string;
  /** The method. @default 'GET' */
  method?: string;
  /** The body, sent as it is. */
  body?: string;
  /** The headers of the request. */
  headers?: Record<string, string>;
  /** The user of the session; `null` without one. @default ADA */
  userId?: string | null;
  /** The time of the server. @default TEST_NOW */
  now?: number;
}

/** Sends a request to the routes of the history. */
const send = ({
  path,
  method = 'GET',
  body,
  headers = {},
  userId = ADA,
  now = TEST_NOW
}: SendParams) =>
  answerHistoryRequest({
    request: new Request(`${SITE}${path}`, { method, body, headers }),
    database,
    userId,
    now
  });

/** Sends changes with `POST /api/history`. */
const postChanges = (changes: unknown[], now = TEST_NOW) =>
  send({
    path: '/api/history',
    method: 'POST',
    body: JSON.stringify({ changes }),
    headers: JSON_HEADERS,
    now
  });

/** Asks for the changes since a stamp. */
const getChanges = async (since: string | null, now = TEST_NOW) => {
  const path = since === null ? '/api/history' : `/api/history?since=${since}`;
  const response = await send({ path, now });

  return { response, body: (await response.json()) as HistoryChangesResponse };
};

beforeEach(() => {
  sqlite = createTestDatabase();
  sqlite.exec(SEED_USER);
  database = createFakeD1(sqlite);
});

afterEach(() => {
  sqlite.close();
});

describe('readSince', () => {
  it.each([
    ['1765290000000', 1765290000000],
    ['1', 1]
  ])('reads %s', (value, expected) => {
    expect(readSince(value)).toBe(expected);
  });

  it.each([[null], [''], ['0'], ['-5'], ['1.5'], ['abc'], ['1e400'], ['9007199254740993']])(
    'reads %j as the whole history',
    value => {
      expect(readSince(value)).toBe(0);
    }
  );
});

describe('toChange', () => {
  it('reads an entry and a deletion mark', () => {
    const entry = createTestEntry();
    const mark = createDeletionMark({ id: 'gone', createdAt: TEST_NOW, deletedAt: TEST_NOW });

    expect(toChange(JSON.parse(JSON.stringify(entry)))).toEqual(entry);
    expect(toChange(mark)).toEqual(mark);
  });

  it('accepts an identifier of 64 characters and refuses one of 65', () => {
    expect(toChange(createTestEntry({ id: 'a'.repeat(64) }))).not.toBeNull();
    expect(toChange(createTestEntry({ id: 'a'.repeat(65) }))).toBeNull();
  });

  it.each([[null], ['entry'], [{}], [{ ...createTestEntry(), id: '' }], [[]]])(
    'refuses %j',
    value => {
      expect(toChange(value)).toBeNull();
    }
  );
});

describe('POST /api/history', () => {
  it('keeps the changes, stamped by the server, and says how many', async () => {
    const entry = createTestEntry({ updatedAt: 1 });
    const response = await postChanges([entry], TEST_NOW + 7);

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe(NO_STORE_CACHE_CONTROL);
    expect((await response.json()) as HistoryWriteResponse).toEqual({ written: 1 });
    expect((await getChanges('0')).body.entries).toEqual([{ ...entry, updatedAt: TEST_NOW + 7 }]);
  });

  it('leaves out a change that does not read, the others kept', async () => {
    const entry = createTestEntry();
    const response = await postChanges([{ id: 'broken' }, entry, 'text']);

    expect(await response.json()).toEqual({ written: 1 });
  });

  it('keeps the last of two changes of one entry', async () => {
    const entry = createTestEntry();

    await postChanges([entry, { ...entry, note: 'Dernière' }]);

    expect((await getChanges('0')).body.entries).toEqual([
      { ...entry, note: 'Dernière', updatedAt: TEST_NOW }
    ]);
  });

  it('accepts an empty list without writing', async () => {
    const response = await postChanges([]);

    expect(await response.json()).toEqual({ written: 0 });
  });

  it('accepts 100 changes and refuses 101 with a 413 status', async () => {
    const hundred = Array.from({ length: MAX_CHANGES_PER_REQUEST }, () => createTestEntry());

    expect((await postChanges(hundred)).status).toBe(200);
    expect((await postChanges([...hundred, createTestEntry()])).status).toBe(413);
  });

  it('refuses a body larger than 1 MiB with a 413 status', async () => {
    const response = await send({
      path: '/api/history',
      method: 'POST',
      body: JSON.stringify({ changes: [], padding: 'x'.repeat(MAX_REQUEST_BYTES) }),
      headers: JSON_HEADERS
    });

    expect(response.status).toBe(413);
  });

  it('refuses a body that declares more than 1 MiB before reading it', async () => {
    const response = await send({
      path: '/api/history',
      method: 'POST',
      body: '{"changes":[]}',
      headers: { ...JSON_HEADERS, 'Content-Length': String(MAX_REQUEST_BYTES + 1) }
    });

    expect(response.status).toBe(413);
  });

  it.each([
    ['text/plain', 415],
    ['application/x-www-form-urlencoded', 415],
    ['multipart/form-data; boundary=x', 415],
    ['application/json; charset=utf-8', 200],
    ['Application/JSON', 200]
  ])('answers a body sent as %s with %d', async (type, status) => {
    const response = await send({
      path: '/api/history',
      method: 'POST',
      body: JSON.stringify({ changes: [] }),
      headers: { 'Content-Type': type }
    });

    expect(response.status).toBe(status);
  });

  it('refuses a body without a type with a 415 status', async () => {
    const response = await answerHistoryRequest({
      request: new Request(`${SITE}/api/history`, {
        method: 'POST',
        body: new Blob(['{"changes":[]}'])
      }),
      database,
      userId: ADA,
      now: TEST_NOW
    });

    expect(response.status).toBe(415);
  });

  it.each([['{'], ['null'], ['[]'], ['{"changes":"all"}'], ['{"changes":{}}'], ['{}']])(
    'refuses the body %s with a 400 status',
    async body => {
      const response = await send({
        path: '/api/history',
        method: 'POST',
        body,
        headers: JSON_HEADERS
      });

      expect(response.status).toBe(400);
    }
  );
});

describe('GET /api/history', () => {
  it('gives the whole history without a stamp, and the stamp to send next time', async () => {
    const [first, second] = [createTestEntry(), createTestEntry()];

    await postChanges([first, second], TEST_NOW);

    const { response, body } = await getChanges(null);

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe(NO_STORE_CACHE_CONTROL);
    expect(body).toEqual({
      entries: [
        { ...first, updatedAt: TEST_NOW },
        { ...second, updatedAt: TEST_NOW + 1 }
      ],
      cursor: TEST_NOW + 1,
      isFullHistory: true
    });
  });

  it('gives an empty history with the stamp 0', async () => {
    expect((await getChanges('0')).body).toEqual({
      entries: [],
      cursor: 0,
      isFullHistory: true
    });
  });

  it('gives the changes since a recent stamp only, and keeps it when none', async () => {
    const [old, recent] = [createTestEntry(), createTestEntry()];

    await postChanges([old], TEST_NOW);
    await postChanges([recent], TEST_NOW + 10);

    expect((await getChanges(String(TEST_NOW), TEST_NOW + 20)).body).toEqual({
      entries: [{ ...recent, updatedAt: TEST_NOW + 10 }],
      cursor: TEST_NOW + 10,
      isFullHistory: false
    });
    expect((await getChanges(String(TEST_NOW + 10), TEST_NOW + 20)).body).toEqual({
      entries: [],
      cursor: TEST_NOW + 10,
      isFullHistory: false
    });
  });

  it('gives a deletion mark with the stamp of the server', async () => {
    const mark = createDeletionMark({ id: 'gone', createdAt: TEST_NOW, deletedAt: TEST_NOW - 50 });

    await postChanges([mark], TEST_NOW);

    expect((await getChanges('1', TEST_NOW)).body.cursor).toBe(TEST_NOW);
  });

  it('gives the whole history to a stamp older than the purge of the marks', async () => {
    const entry = createTestEntry();
    const now = TEST_NOW + DELETION_MARK_LIFETIME_MS + 1;

    await postChanges([entry], TEST_NOW - 1);

    const { body } = await getChanges(String(TEST_NOW), now);

    expect(body.isFullHistory).toBe(true);
    expect(body.entries).toEqual([{ ...entry, updatedAt: TEST_NOW - 1 }]);
  });

  it('keeps a stamp exactly as old as the purge', async () => {
    const { body } = await getChanges(String(TEST_NOW), TEST_NOW + DELETION_MARK_LIFETIME_MS);

    expect(body.isFullHistory).toBe(false);
  });

  it('reads a stamp that is not a number as the whole history', async () => {
    expect((await getChanges('abc')).body.isFullHistory).toBe(true);
  });

  it('sees two devices edit the same entry: the change received last wins', async () => {
    const entry = createTestEntry();

    await postChanges([entry], TEST_NOW);

    const { cursor } = (await getChanges(null)).body;

    // The phone, offline, saved its note first; the laptop pinned it later, but its change
    // reaches the server first.
    await postChanges([{ ...entry, pinned: true, updatedAt: TEST_NOW + 200 }], TEST_NOW + 300);
    await postChanges([{ ...entry, note: 'Téléphone', updatedAt: TEST_NOW + 100 }], TEST_NOW + 400);

    expect((await getChanges(String(cursor), TEST_NOW + 500)).body.entries).toEqual([
      { ...entry, note: 'Téléphone', updatedAt: TEST_NOW + 400 }
    ]);
  });
});

describe('GET /api/history/export', () => {
  it('gives the history as a CSV file to save, in the time zone asked', async () => {
    await postChanges([
      createTestEntry({ createdAt: Date.UTC(2026, 11, 9, 13, 32), note: 'Loyer' }),
      createDeletionMark({ id: 'gone', createdAt: TEST_NOW, deletedAt: TEST_NOW })
    ]);

    const response = await send({ path: '/api/history/export?tz=Europe%2FParis' });
    const text = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe(CSV_CONTENT_TYPE);
    expect(response.headers.get('Content-Disposition')).toBe(CSV_CONTENT_DISPOSITION);
    expect(response.headers.get('Cache-Control')).toBe(NO_STORE_CACHE_CONTROL);
    expect(text.split('\r\n')).toHaveLength(3);
    expect(text).toContain('2026-12-09 14:32;');
    expect(text).toContain(';Loyer;non');
  });

  it('gives the dates in UTC without a time zone', async () => {
    await postChanges([createTestEntry({ createdAt: Date.UTC(2026, 11, 9, 13, 32) })]);

    expect(await (await send({ path: '/api/history/export' })).text()).toContain(
      '2026-12-09 13:32;'
    );
  });

  it('answers HEAD', async () => {
    expect((await send({ path: '/api/history/export', method: 'HEAD' })).status).toBe(200);
  });
});

describe('answerHistoryRequest', () => {
  it.each([
    ['/api/history', 'GET'],
    ['/api/history', 'POST'],
    ['/api/history/export', 'GET']
  ])('answers %s %s without a session with a 401 status', async (path, method) => {
    const response = await send({
      path,
      method,
      body: method === 'POST' ? '{"changes":[]}' : undefined,
      headers: JSON_HEADERS,
      userId: null
    });

    expect(response.status).toBe(401);
    expect(response.headers.get('Cache-Control')).toBe(NO_STORE_CACHE_CONTROL);
  });

  it.each([
    ['/api/history', 'PUT', 'GET, POST'],
    ['/api/history', 'DELETE', 'GET, POST'],
    ['/api/history/export', 'POST', 'GET, HEAD']
  ])('answers %s %s with a 405 status and the methods allowed', async (path, method, allow) => {
    const response = await send({ path, method });

    expect(response.status).toBe(405);
    expect(response.headers.get('Allow')).toBe(allow);
  });

  it('never gives the history of another user', async () => {
    await postChanges([createTestEntry()]);

    const response = await send({ path: '/api/history', userId: 'user-grace' });

    expect(((await response.json()) as HistoryChangesResponse).entries).toEqual([]);
  });
});
