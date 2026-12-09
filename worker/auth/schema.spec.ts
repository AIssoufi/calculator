import { getMigrations } from 'better-auth/db/migration';
import type { DatabaseSync } from 'node:sqlite';

import { DISCARDED_FIELDS } from './constants';
import { createAuth } from './createAuth';
import { createTestDatabase, readColumns } from './testUtils';

// The schema of migrations/0001_accounts.sql, checked against the privacy page (decision 0017,
// R13): « nous ne récupérons que votre nom et votre adresse e-mail. Nous ne gardons ni votre photo
// de profil, ni votre adresse IP. »

/** What each table may keep, besides its ids, its dates and the fields refused below. */
const KEPT_COLUMNS = {
  user: [
    'id',
    'name',
    'email',
    'emailVerified',
    'displayName',
    'settings',
    'createdAt',
    'updatedAt'
  ],
  session: ['id', 'token', 'expiresAt', 'userId', 'provider', 'createdAt', 'updatedAt'],
  account: ['id', 'accountId', 'providerId', 'userId', 'createdAt', 'updatedAt'],
  verification: ['id', 'identifier', 'value', 'expiresAt', 'createdAt', 'updatedAt']
} as const;

/** The rows that each table needs before a refused field can be tried. */
const SEED = `
  INSERT INTO "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt")
    VALUES ('u', 'Ada', 'ada@example.org', 1, '2026-12-08', '2026-12-08');
  INSERT INTO "session" ("id", "expiresAt", "token", "userId", "createdAt", "updatedAt")
    VALUES ('s', '2026-12-15', 't', 'u', '2026-12-08', '2026-12-08');
  INSERT INTO "account" ("id", "accountId", "providerId", "userId", "createdAt", "updatedAt")
    VALUES ('a', '1815', 'github', 'u', '2026-12-08', '2026-12-08');
`;

let database: DatabaseSync;

beforeEach(() => {
  database = createTestDatabase();
});

afterEach(() => {
  database.close();
});

describe('the schema of the accounts', () => {
  it('holds every table and column that Better Auth needs, as the app configures it', async () => {
    const { toBeCreated, toBeAdded } = await getMigrations(
      createAuth({ database, secrets: { secret: 'secret', providers: {} }, baseURL: 'https://x' })
        .options
    );

    expect(toBeCreated).toEqual([]);
    expect(toBeAdded).toEqual([]);
  });

  it.each(Object.entries(KEPT_COLUMNS))(
    'keeps in %s only its kept columns and the refused ones',
    (table, kept) => {
      const refused = DISCARDED_FIELDS[table as keyof typeof DISCARDED_FIELDS] ?? [];

      expect(readColumns({ database, table }).sort()).toEqual([...kept, ...refused].sort());
    }
  );

  it.each(
    Object.entries(DISCARDED_FIELDS).flatMap(([table, fields]) =>
      fields.map(field => [table, field])
    )
  )('refuses any value in %s.%s', (table, field) => {
    database.exec(SEED);

    expect(() => database.exec(`UPDATE "${table}" SET "${field}" = 'kept' WHERE 1`)).toThrow(
      /CHECK constraint failed/
    );
  });

  it('accepts an empty value in the refused columns', () => {
    database.exec(SEED);

    expect(() => database.exec(`UPDATE "user" SET "image" = NULL`)).not.toThrow();
  });

  it('deletes the sessions and the accounts of a deleted user', () => {
    database.exec(SEED);
    database.exec(`DELETE FROM "user" WHERE "id" = 'u'`);

    expect(database.prepare('SELECT count(*) AS n FROM "session"').get()).toEqual({ n: 0 });
    expect(database.prepare('SELECT count(*) AS n FROM "account"').get()).toEqual({ n: 0 });
  });

  it('keeps the settings as a JSON object of 256 characters at most, or none', () => {
    database.exec(SEED);

    const setSettings = (value: string | null) =>
      database.prepare('UPDATE "user" SET "settings" = ? WHERE "id" = \'u\'').run(value);

    expect(() => setSettings('{"effects":"soft"}')).not.toThrow();
    expect(() => setSettings(`{"effects":"${'a'.repeat(242)}"}`)).not.toThrow();
    expect(() => setSettings(null)).not.toThrow();

    for (const refused of ['', 'soft', '[]', '"soft"', '{', `{"effects":"${'a'.repeat(243)}"}`]) {
      expect(() => setSettings(refused), refused).toThrow(/CHECK constraint failed/);
    }
  });
});
