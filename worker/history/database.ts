import { DELETION_MARK_LIFETIME_MS } from '../../src/features/history/constants';
import type { HistoryEntry } from '../../src/features/history/types';
import { toHistoryEntry } from '../../src/features/history/utils/parse';

/** The part of the D1 database that the history uses, which the tests give over `node:sqlite`. */
export type HistoryDatabase = Pick<D1Database, 'prepare' | 'batch'>;

/** A row of the table `history_entry` (`migrations/0002_history.sql`). */
interface HistoryRow {
  /** The identifier of the entry. */
  id: string;
  /** The terms of the calculation, as JSON; `[]` in a deletion mark. */
  expression: string;
  /** The result, as the engine writes it; `''` in a deletion mark. */
  result: string;
  /** The full value of a rounded result, or `null`. */
  resultFullValue: string | null;
  /** `1` when the result is rounded, `0` when it is not, `null` for an entry kept before #182. */
  isResultRounded: number | null;
  /** The author of a calculation of a shared session, as JSON, or `null`. */
  author: string | null;
  /** The note, `''` without one. */
  note: string;
  /** `1` when the entry is pinned. */
  pinned: number;
  /** When the calculation was made, in milliseconds since the epoch. */
  createdAt: number;
  /** The stamp of the server, in milliseconds since the epoch. */
  updatedAt: number;
  /** When the entry was deleted, or `null` while it is shown. */
  deletedAt: number | null;
}

/** Parameters shared by the queries of one user. */
interface UserQueryParams {
  /** The database. */
  database: HistoryDatabase;
  /** The identifier of the signed-in user. */
  userId: string;
}

/** Parameters of {@link readChanges}. */
export interface ReadChangesParams extends UserQueryParams {
  /** The last stamp the browser received; `0` reads the whole history. */
  since: number;
}

/** Parameters of {@link writeChanges}. */
export interface WriteChangesParams extends UserQueryParams {
  /** The changes, checked already. */
  changes: readonly HistoryEntry[];
  /** The time of the server, in milliseconds since the epoch. */
  now: number;
}

/** The changes of a user since a stamp, oldest first. */
const SELECT_CHANGES = `
  select * from "history_entry"
  where "userId" = ?1 and "updatedAt" > ?2
  order by "updatedAt"`;

/** The entries a user sees, newest calculation first, without the deletion marks. */
const SELECT_SHOWN_ENTRIES = `
  select * from "history_entry"
  where "userId" = ?1 and "deletedAt" is null
  order by "createdAt" desc`;

/**
 * Writes a change. Its stamp is the time of the server, or one millisecond after the last stamp of
 * the user when that is later: each stamp of a user is later than every other, in the order the
 * database writes them, so that a browser that asks for the changes since the last stamp it
 * received misses none. A change of an entry the server holds replaces it whole: the latest change
 * wins (0018), and the date of the calculation stays.
 */
const UPSERT_ENTRY = `
  insert into "history_entry" (
    "userId", "id", "expression", "result", "resultFullValue", "isResultRounded", "author",
    "note", "pinned", "createdAt", "updatedAt", "deletedAt"
  ) values (
    ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10,
    max(?11, coalesce((select max("updatedAt") from "history_entry" where "userId" = ?1), 0) + 1),
    ?12
  )
  on conflict ("userId", "id") do update set
    "expression" = excluded."expression",
    "result" = excluded."result",
    "resultFullValue" = excluded."resultFullValue",
    "isResultRounded" = excluded."isResultRounded",
    "author" = excluded."author",
    "note" = excluded."note",
    "pinned" = excluded."pinned",
    "updatedAt" = excluded."updatedAt",
    "deletedAt" = excluded."deletedAt"`;

/** Deletes the deletion marks of a user stamped before a time (0018: kept 30 days). */
const PURGE_MARKS = `
  delete from "history_entry"
  where "userId" = ?1 and "deletedAt" is not null and "updatedAt" < ?2`;

/** Turns `0` and `1` of a column into a boolean, and `null` into `undefined`. */
const toOptionalBoolean = (value: number | null) => (value === null ? undefined : value === 1);

/**
 * Reads a row of the table as an entry of the history, checked as the local storage checks its
 * entries, so that a row altered by hand never reaches a browser. The entry keeps the stamp of the
 * server, a deletion mark too, which the local storage would date by its deletion.
 *
 * @param row - A row of `history_entry`.
 * @returns The entry, or `null` when a field does not read.
 */
export const toEntry = (row: HistoryRow): HistoryEntry | null => {
  let entry: HistoryEntry | null;

  try {
    entry = toHistoryEntry({
      id: row.id,
      expression: JSON.parse(row.expression),
      result: row.result,
      resultFullValue: row.resultFullValue ?? undefined,
      isResultRounded: toOptionalBoolean(row.isResultRounded),
      author: row.author === null ? undefined : JSON.parse(row.author),
      note: row.note,
      pinned: row.pinned === 1,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      deletedAt: row.deletedAt
    });
  } catch {
    return null;
  }

  return entry === null ? null : { ...entry, updatedAt: row.updatedAt };
};

/** Reads the rows of a query as entries, leaving out a row that does not read. */
const toEntries = (rows: readonly HistoryRow[]) =>
  rows.flatMap(row => {
    const entry = toEntry(row);

    return entry === null ? [] : [entry];
  });

/** Parameters of {@link toUpsertValues}. */
interface ToUpsertValuesParams {
  /** The identifier of the user. */
  userId: string;
  /** The change. */
  entry: HistoryEntry;
  /** The time of the server, in milliseconds since the epoch. */
  now: number;
}

/** Gives the values of {@link UPSERT_ENTRY} for a change, in the order of its parameters. */
const toUpsertValues = ({ userId, entry, now }: ToUpsertValuesParams) => [
  userId,
  entry.id,
  JSON.stringify(entry.expression),
  entry.result,
  entry.resultFullValue ?? null,
  entry.isResultRounded === undefined ? null : Number(entry.isResultRounded),
  entry.author === undefined ? null : JSON.stringify(entry.author),
  entry.note,
  Number(entry.pinned),
  entry.createdAt,
  now,
  entry.deletedAt
];

/**
 * Reads the changes of a user since a stamp: the entries and the deletion marks the server stamped
 * after it, oldest first.
 *
 * @returns The entries, each with its stamp; a row that does not read is left out.
 */
export const readChanges = async ({ database, userId, since }: ReadChangesParams) => {
  const { results } = await database.prepare(SELECT_CHANGES).bind(userId, since).all<HistoryRow>();

  return toEntries(results);
};

/**
 * Reads the entries a user sees, for the export: newest calculation first, without the deletion
 * marks.
 *
 * @returns The entries; a row that does not read is left out.
 */
export const readShownEntries = async ({ database, userId }: UserQueryParams) => {
  const { results } = await database.prepare(SELECT_SHOWN_ENTRIES).bind(userId).all<HistoryRow>();

  return toEntries(results);
};

/**
 * Writes the changes of a browser, in their order, in one transaction, each stamped by the server
 * (see {@link UPSERT_ENTRY}), then purges the deletion marks of the user stamped more than 30 days
 * ago (0018).
 */
export const writeChanges = async ({ database, userId, changes, now }: WriteChangesParams) => {
  const upserts = changes.map(entry =>
    database.prepare(UPSERT_ENTRY).bind(...toUpsertValues({ userId, entry, now }))
  );
  const purge = database.prepare(PURGE_MARKS).bind(userId, now - DELETION_MARK_LIFETIME_MS);

  await database.batch([...upserts, purge]);
};
