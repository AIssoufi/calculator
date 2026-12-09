import type { DatabaseSync } from 'node:sqlite';

import { createTestEntry, TEST_NOW } from '../../src/features/history/testUtils';
import type { HistoryChangesResponse } from '../../src/features/history/types';
import { readUserId } from '../auth/readUserId';
import { createTestDatabase } from '../auth/testUtils';
import { createFakeD1 } from '../testing/d1';
import type { Env } from '../types';
import { writeChanges } from './database';
import { isHistoryPath, serveHistory } from './serve';

// The session of a request, which createAuth.spec.ts reads from a real sign-in: here, the user
// that a test chooses. Better Auth itself is left out, since it cannot open the fake D1 of the
// tests, which the history reads.
vi.mock('../auth/readUserId', () => ({ readUserId: vi.fn() }));
vi.mock('../auth/createAuth', async importOriginal => ({
  ...(await importOriginal<typeof import('../auth/createAuth')>()),
  createAuth: vi.fn(() => ({}))
}));

const SITE = 'https://calculator.issoufi.fr';
const SECRET = 'a-secret-of-the-tests-long-enough-for-better-auth';
const ADA = 'user-ada';

let sqlite: DatabaseSync;

/** Bindings of a Worker whose accounts are on, on the fake D1 of the tests. */
const createEnv = (changes: Partial<Env> = {}): Env =>
  ({
    BETTER_AUTH_SECRET: SECRET,
    DB: createFakeD1(sqlite),
    ...changes
  }) as Env;

beforeEach(() => {
  sqlite = createTestDatabase();
  sqlite.exec(`
    INSERT INTO "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt")
      VALUES ('${ADA}', 'Ada', 'ada@example.org', 1, '2026-12-08', '2026-12-08');
  `);
});

afterEach(() => {
  sqlite.close();
  vi.mocked(readUserId).mockReset();
});

describe('isHistoryPath', () => {
  it.each([
    ['/api/history', true],
    ['/api/history/export', true],
    ['/api/history/', false],
    ['/api/history/other', false],
    ['/api/historyx', false],
    ['/api/auth/get-session', false],
    ['', false]
  ])('tells %j: %s', (pathname, expected) => {
    expect(isHistoryPath(pathname)).toBe(expected);
  });
});

describe('serveHistory', () => {
  it('answers with the history of the user of the session', async () => {
    const entry = createTestEntry();

    await writeChanges({
      database: createFakeD1(sqlite),
      userId: ADA,
      changes: [entry],
      now: TEST_NOW
    });
    vi.mocked(readUserId).mockResolvedValueOnce(ADA);

    const response = await serveHistory({
      request: new Request(`${SITE}/api/history`),
      env: createEnv()
    });

    expect(response?.status).toBe(200);
    expect(((await response?.json()) as HistoryChangesResponse).entries).toEqual([
      { ...entry, updatedAt: TEST_NOW }
    ]);
  });

  it('answers 401 without a session', async () => {
    vi.mocked(readUserId).mockResolvedValueOnce(null);

    const response = await serveHistory({
      request: new Request(`${SITE}/api/history`),
      env: createEnv()
    });

    expect(response?.status).toBe(401);
  });

  it.each([
    ['without a database', { DB: undefined }],
    ['without the secret of Better Auth', { BETTER_AUTH_SECRET: undefined }],
    ['with an empty secret', { BETTER_AUTH_SECRET: '' }]
  ])('gives null %s, never asking for the session', async (_case, changes) => {
    const response = await serveHistory({
      request: new Request(`${SITE}/api/history`),
      env: createEnv(changes)
    });

    expect(response).toBeNull();
    expect(readUserId).not.toHaveBeenCalled();
  });
});
